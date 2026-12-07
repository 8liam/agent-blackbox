import { MODEL_FAMILIES, PRICES_PER_MTOK } from "../trace/trace.config";
import type { Run } from "../trace/trace.types";
import type { Metrics } from "./analysis.types";

export function priceFor(model: string): (typeof PRICES_PER_MTOK)[keyof typeof PRICES_PER_MTOK] {
  const lower = model.toLowerCase();
  const family = MODEL_FAMILIES.find((f) => lower.includes(f));
  return PRICES_PER_MTOK[family ?? "default"];
}

export function computeMetrics(run: Run): Metrics {
  const m: Metrics = { wallMs: 0, llmCalls: 0, toolCalls: 0, toolErrors: 0, inTokens: 0, cacheReadTokens: 0, outTokens: 0, costUsd: 0, toolMs: 0, llmMs: 0 };
  for (const s of run.steps) {
    m.wallMs = Math.max(m.wallMs, s.t0 + s.dur);
    if (s.kind === "llm") {
      const p = priceFor(s.model);
      m.llmCalls++;
      m.inTokens += s.inTokens;
      m.cacheReadTokens += s.cacheReadTokens;
      m.outTokens += s.outTokens;
      m.llmMs += s.dur;
      m.costUsd += (s.inTokens * p.input + s.cacheReadTokens * p.cacheRead + s.outTokens * p.output) / 1e6;
    } else if (s.kind === "tool") {
      m.toolCalls++;
      m.toolMs += s.dur;
      if (s.isError) m.toolErrors++;
    }
  }
  return m;
}

export function fmtMs(ms: number): string {
  if (ms < 1000) return `${Math.round(ms)}ms`;
  const s = ms / 1000;
  if (s < 60) return `${s.toFixed(1)}s`;
  return `${Math.floor(s / 60)}m ${Math.round(s % 60)}s`;
}

export function fmtTokens(n: number): string {
  return n >= 1e6 ? `${(n / 1e6).toFixed(2)}M` : n >= 1e3 ? `${(n / 1e3).toFixed(1)}k` : String(n);
}

export function fmtUsd(n: number): string {
  return n < 0.01 ? `$${n.toFixed(4)}` : `$${n.toFixed(2)}`;
}
