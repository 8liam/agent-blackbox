import type { SmellsPanelProps } from "./smells-panel.types";

export function SmellsPanel({ smells, onJump }: SmellsPanelProps) {
  if (smells.length === 0) return <p className="clean">No smells found. This run looks tight.</p>;
  return (
    <ul className="smells">
      {smells.map((s, i) => (
        <li key={i} className={`smell ${s.severity}`}>
          <button type="button" onClick={() => onJump(s.stepIds[0])}>
            <span className="sev">{s.severity}</span>
            <strong>{s.title}</strong>
            <span className="muted">{s.detail}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
