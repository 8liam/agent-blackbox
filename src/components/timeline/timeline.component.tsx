import { useMemo } from "react";
import { fmtMs } from "../../lib/analysis/metrics";
import type { Step } from "../../lib/trace/trace.types";
import { TL } from "./timeline.config";
import type { TimelineProps } from "./timeline.types";

export function Timeline({ run, selectedId, flaggedIds, onSelect }: TimelineProps) {
  const { lanes, wall } = useMemo(() => {
    const names: string[] = [TL.modelLane];
    let w = 1;
    for (const s of run.steps) {
      w = Math.max(w, s.t0 + s.dur);
      if (s.kind === "tool" && !names.includes(s.name)) names.push(s.name);
    }
    return { lanes: names, wall: w };
  }, [run]);

  const plotW = TL.width - TL.labelWidth;
  const x = (t: number): number => TL.labelWidth + (t / wall) * plotW;
  const height = TL.axisHeight + lanes.length * TL.laneHeight + 6;
  const laneOf = (s: Step): number => (s.kind === "tool" ? lanes.indexOf(s.name) : 0);

  return (
    <svg viewBox={`0 0 ${TL.width} ${height}`} className="timeline" role="img" aria-label="Run timeline">
      {Array.from({ length: TL.ticks + 1 }, (_, i) => {
        const t = (wall * i) / TL.ticks;
        return (
          <g key={i}>
            <line x1={x(t)} x2={x(t)} y1={TL.axisHeight - 4} y2={height} className="grid" />
            <text x={x(t)} y={12} textAnchor={i === TL.ticks ? "end" : i === 0 ? "start" : "middle"} className="tick">
              {fmtMs(t)}
            </text>
          </g>
        );
      })}
      {lanes.map((name, i) => (
        <g key={name}>
          <rect x={0} y={TL.axisHeight + i * TL.laneHeight} width={TL.width} height={TL.laneHeight} className={i % 2 ? "lane odd" : "lane"} />
          <text x={6} y={TL.axisHeight + i * TL.laneHeight + 16} className="lane-label">
            {name}
          </text>
        </g>
      ))}
      {run.steps.map((s) => {
        const y = TL.axisHeight + laneOf(s) * TL.laneHeight + TL.barPad;
        const h = TL.laneHeight - TL.barPad * 2;
        if (s.kind === "user") return <path key={s.id} d={`M${x(s.t0)} ${y} l5 ${h / 2} l-5 ${h / 2} z`} className="bar user" onClick={() => onSelect(s.id)} />;
        const cls = s.kind === "llm" ? "llm" : s.isError ? "tool err" : "tool";
        return (
          <rect
            key={s.id}
            x={x(s.t0)}
            y={y}
            width={Math.max(TL.minBar, (s.dur / wall) * plotW)}
            height={h}
            rx={2}
            className={`bar ${cls} ${flaggedIds.has(s.id) ? "flag" : ""} ${selectedId === s.id ? "sel" : ""}`}
            onClick={() => onSelect(s.id)}
          >
            <title>{s.kind === "llm" ? `model call, ${fmtMs(s.dur)}` : `${s.name}, ${fmtMs(s.dur)}${s.isError ? ", error" : ""}`}</title>
          </rect>
        );
      })}
    </svg>
  );
}
