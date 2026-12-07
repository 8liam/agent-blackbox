import { fmtTokens } from "../../lib/analysis/metrics";
import type { LlmStep } from "../../lib/trace/trace.types";
import type { ContextChartProps } from "./context-chart.types";

const W = 480;
const H = 170;
const PAD = { l: 38, r: 8, t: 10, b: 20 };

export function ContextChart({ run, selectedId, onSelect }: ContextChartProps) {
  const calls = run.steps.filter((s): s is LlmStep => s.kind === "llm");
  if (calls.length < 2) return <p className="muted">Needs at least two model calls.</p>;
  const ctx = calls.map((c) => c.inTokens + c.cacheReadTokens);
  const max = Math.max(...ctx, 1);
  const x = (i: number): number => PAD.l + (i / (calls.length - 1)) * (W - PAD.l - PAD.r);
  const y = (v: number): number => PAD.t + (1 - v / max) * (H - PAD.t - PAD.b);
  const line = ctx.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Context size per model call">
      {[0, 0.5, 1].map((f) => (
        <g key={f}>
          <line x1={PAD.l} x2={W - PAD.r} y1={y(max * f)} y2={y(max * f)} className="grid" />
          <text x={PAD.l - 6} y={y(max * f) + 3} textAnchor="end" className="tick">
            {fmtTokens(Math.round(max * f))}
          </text>
        </g>
      ))}
      <polygon points={`${PAD.l},${H - PAD.b} ${line} ${x(calls.length - 1)},${H - PAD.b}`} className="area" />
      <polyline points={line} fill="none" className="ctxline" />
      {calls.map((c, i) => (
        <circle key={c.id} cx={x(i)} cy={y(ctx[i])} r={selectedId === c.id ? 5 : 3} className={selectedId === c.id ? "dot sel" : "dot"} onClick={() => onSelect(c.id)}>
          <title>{`call ${i + 1}: ${fmtTokens(ctx[i])} tokens in`}</title>
        </circle>
      ))}
      <text x={W - PAD.r} y={H - 5} textAnchor="end" className="tick">
        model call
      </text>
    </svg>
  );
}
