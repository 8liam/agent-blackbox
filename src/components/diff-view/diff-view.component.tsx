import { fmtMs } from "../../lib/analysis/metrics";
import type { ToolStep } from "../../lib/trace/trace.types";
import type { DiffViewProps } from "./diff-view.types";

const argText = (t: ToolStep): string => {
  const j = JSON.stringify(t.args);
  return j.length > 90 ? `${j.slice(0, 90)}…` : j;
};

function Cell({ t, onClick }: { t?: ToolStep; onClick: () => void }) {
  if (!t) return <div className="cell empty" />;
  return (
    <button type="button" className={`cell ${t.isError ? "err" : ""}`} onClick={onClick}>
      <b>{t.name}</b>
      <code>{argText(t)}</code>
      <span className="muted">
        {fmtMs(t.dur)}
        {t.isError ? " · error" : ""}
      </span>
    </button>
  );
}

export function DiffView({ a, b, rows, divergence, onSelect }: DiffViewProps) {
  return (
    <div className="diff">
      <p className="muted">
        {divergence < 0 ? "Identical tool sequences." : `Runs diverge at tool call ${divergence + 1}.`} Left is <b>{a.title}</b>. Right is <b>{b.title}</b>.
      </p>
      <div className="diffgrid">
        {rows.map((r, i) => (
          <div key={i} className={`diffrow ${r.kind} ${i === divergence ? "diverge" : ""}`}>
            <span className="idx">{i + 1}</span>
            <Cell t={r.a} onClick={() => r.a && onSelect(a.id, r.a.id)} />
            <span className="mark">{r.kind === "same" ? "=" : r.kind === "changed" ? "≠" : r.kind === "onlyA" ? "◀" : "▶"}</span>
            <Cell t={r.b} onClick={() => r.b && onSelect(b.id, r.b.id)} />
          </div>
        ))}
      </div>
    </div>
  );
}
