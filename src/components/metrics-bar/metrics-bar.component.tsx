import { fmtMs, fmtTokens, fmtUsd } from "../../lib/analysis/metrics";
import type { Metrics } from "../../lib/analysis/analysis.types";
import type { MetricsBarProps } from "./metrics-bar.types";

interface Cell {
  label: string;
  value: string;
  raw: (m: Metrics) => number;
}

const CELLS: Cell[] = [
  { label: "wall time", value: "", raw: (m) => m.wallMs },
  { label: "est. cost", value: "", raw: (m) => m.costUsd },
  { label: "model calls", value: "", raw: (m) => m.llmCalls },
  { label: "tool calls", value: "", raw: (m) => m.toolCalls },
  { label: "tool errors", value: "", raw: (m) => m.toolErrors },
  { label: "tokens in", value: "", raw: (m) => m.inTokens + m.cacheReadTokens },
  { label: "tokens out", value: "", raw: (m) => m.outTokens },
];

function show(label: string, m: Metrics): string {
  switch (label) {
    case "wall time":
      return fmtMs(m.wallMs);
    case "est. cost":
      return fmtUsd(m.costUsd);
    case "tokens in":
      return fmtTokens(m.inTokens + m.cacheReadTokens);
    case "tokens out":
      return fmtTokens(m.outTokens);
    default:
      return String(CELLS.find((c) => c.label === label)?.raw(m) ?? 0);
  }
}

export function MetricsBar({ metrics, baseline }: MetricsBarProps) {
  return (
    <div className="metrics">
      {CELLS.map((c) => {
        const cur = c.raw(metrics);
        const base = baseline ? c.raw(baseline) : null;
        const delta = base !== null && base > 0 ? ((cur - base) / base) * 100 : null;
        return (
          <div key={c.label} className="metric">
            <small>{c.label}</small>
            <b>{show(c.label, metrics)}</b>
            {delta !== null && Math.abs(delta) >= 1 ? <em className={delta < 0 ? "good" : "bad"}>{delta > 0 ? "+" : ""}{delta.toFixed(0)}%</em> : null}
          </div>
        );
      })}
    </div>
  );
}
