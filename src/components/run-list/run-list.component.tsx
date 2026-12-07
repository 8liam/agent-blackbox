import { useRef, useState, type DragEvent } from "react";
import type { RunListProps } from "./run-list.types";

export function RunList({ runs, selectedId, compareId, tab, error, onPick, onFiles, onRemove }: RunListProps) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const groups = new Map<string, typeof runs>();
  for (const r of runs) groups.set(r.task, [...(groups.get(r.task) ?? []), r]);

  const drop = (e: DragEvent): void => {
    e.preventDefault();
    setOver(false);
    onFiles([...e.dataTransfer.files]);
  };

  return (
    <aside className="runs">
      <div
        className={`drop ${over ? "over" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={drop}
        onClick={() => input.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === "Enter" && input.current?.click()}
      >
        <strong>Drop a trace</strong>
        <span>Claude Code .jsonl or a blackbox .json. Parsed in your browser, never uploaded.</span>
        <input ref={input} type="file" accept=".jsonl,.json" multiple hidden onChange={(e) => onFiles([...(e.target.files ?? [])])} />
      </div>
      {error ? <p className="err-note">{error}</p> : null}
      {[...groups.entries()].map(([task, rs]) => (
        <div key={task} className="group">
          <h3>{task}</h3>
          {rs.map((r) => (
            <div key={r.id} className={`runrow ${r.id === selectedId ? "sel" : ""} ${tab === "compare" && r.id === compareId ? "cmp" : ""}`}>
              <button type="button" onClick={() => onPick(r.id)}>
                <span>{r.title}</span>
                <small>
                  {r.model}
                  {r.source === "sample" ? " · sample" : ""}
                </small>
              </button>
              {r.source === "upload" ? (
                <button type="button" className="x" aria-label="Remove run" onClick={() => onRemove(r.id)}>
                  ×
                </button>
              ) : null}
            </div>
          ))}
        </div>
      ))}
    </aside>
  );
}
