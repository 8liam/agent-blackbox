import type { Run, ToolStep } from "../trace/trace.types";
import { SMELL_TEXT, THRESHOLDS } from "./analysis.config";
import type { Severity, Smell } from "./analysis.types";
import { fmtMs, fmtTokens } from "./metrics";

export function signature(t: ToolStep): string {
  return `${t.name}:${stableStringify(t.args)}`;
}

export function stableStringify(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(stableStringify).join(",")}]`;
  if (typeof v === "object" && v !== null)
    return `{${Object.entries(v)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, x]) => `${JSON.stringify(k)}:${stableStringify(x)}`)
      .join(",")}}`;
  return JSON.stringify(v) ?? "null";
}

const median = (xs: number[]): number => {
  if (xs.length === 0) return 0;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
};

export function detectSmells(run: Run): Smell[] {
  const out: Smell[] = [];
  const tools = run.steps.filter((s): s is ToolStep => s.kind === "tool");

  const bySig = new Map<string, ToolStep[]>();
  for (const t of tools) bySig.set(signature(t), [...(bySig.get(signature(t)) ?? []), t]);
  for (const group of bySig.values()) {
    if (group.length < THRESHOLDS.repeatMin) continue;
    const wasted = group.slice(1).reduce((a, t) => a + t.dur, 0);
    const sev: Severity = group.length >= 4 ? "high" : "medium";
    out.push({
      kind: "repeat",
      severity: sev,
      title: `${SMELL_TEXT.repeat}: ${group[0].name} x${group.length}`,
      detail: `Same arguments each time. Repeats cost ${fmtMs(wasted)} of tool time.`,
      stepIds: group.map((t) => t.id),
    });
  }

  for (let i = 0; i < tools.length; i++) {
    if (!tools[i].isError) continue;
    const name = tools[i].name;
    const chain = [tools[i]];
    for (let j = i + 1; j < tools.length && j <= i + THRESHOLDS.retryWindow + chain.length; j++) {
      if (tools[j].name === name) chain.push(tools[j]);
      if (chain.length >= THRESHOLDS.retryChain && chain.filter((c) => c.isError).length >= THRESHOLDS.retryChain - 1) break;
    }
    if (chain.length >= THRESHOLDS.retryChain && chain.filter((c) => c.isError).length >= THRESHOLDS.retryChain - 1) {
      out.push({
        kind: "retry",
        severity: "high",
        title: `${SMELL_TEXT.retry}: ${name}`,
        detail: `${chain.filter((c) => c.isError).length} failures in ${chain.length} attempts. The agent kept retrying without changing approach.`,
        stepIds: chain.map((c) => c.id),
      });
      i += chain.length - 1;
    }
  }

  const med = median(tools.map((t) => t.dur));
  for (const t of tools)
    if (t.dur >= THRESHOLDS.slowMinMs && t.dur > med * THRESHOLDS.slowFactor)
      out.push({ kind: "slow", severity: "low", title: `${SMELL_TEXT.slow}: ${t.name}`, detail: `${fmtMs(t.dur)}, ${(t.dur / Math.max(med, 1)).toFixed(0)}x the median tool call.`, stepIds: [t.id] });

  for (const t of tools)
    if (t.result.length >= THRESHOLDS.bigResultChars)
      out.push({ kind: "bigResult", severity: "medium", title: `${SMELL_TEXT.bigResult}: ${t.name}`, detail: `${(t.result.length / 1000).toFixed(0)}k characters went back into context.`, stepIds: [t.id] });

  const llms = run.steps.filter((s) => s.kind === "llm");
  if (llms.length >= 3) {
    const ctx = (s: (typeof llms)[number]): number => (s.kind === "llm" ? s.inTokens + s.cacheReadTokens : 0);
    const first = ctx(llms[0]);
    const last = ctx(llms[llms.length - 1]);
    if (last >= THRESHOLDS.contextMinTokens && last > first * THRESHOLDS.contextGrowthFactor)
      out.push({ kind: "context", severity: "medium", title: SMELL_TEXT.context, detail: `Context grew from ${fmtTokens(first)} to ${fmtTokens(last)} tokens over ${llms.length} model calls.`, stepIds: [llms[llms.length - 1].id] });
  }

  const order: Record<Severity, number> = { high: 0, medium: 1, low: 2 };
  return out.sort((a, b) => order[a.severity] - order[b.severity]);
}
