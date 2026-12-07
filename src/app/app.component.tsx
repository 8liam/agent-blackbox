import { useCallback, useEffect, useMemo, useState } from "react";
import { ContextChart } from "../components/context-chart/context-chart.component";
import { DiffView } from "../components/diff-view/diff-view.component";
import { MetricsBar } from "../components/metrics-bar/metrics-bar.component";
import { Panel } from "../components/panel/panel.component";
import { RunList } from "../components/run-list/run-list.component";
import { SmellsPanel } from "../components/smells-panel/smells-panel.component";
import { StepDetail } from "../components/step-detail/step-detail.component";
import { Timeline } from "../components/timeline/timeline.component";
import { diffRuns, divergenceIndex } from "../lib/analysis/diff";
import { computeMetrics } from "../lib/analysis/metrics";
import { detectSmells } from "../lib/analysis/smells";
import { loadSamples } from "../lib/samples/load-samples";
import { importFile } from "../lib/trace/import";
import type { Run } from "../lib/trace/trace.types";
import { COPY } from "./app.config";

type Tab = "inspect" | "compare";

export function App() {
  const [runs, setRuns] = useState<Run[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [compareId, setCompareId] = useState<string | null>(null);
  const [stepId, setStepId] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("inspect");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadSamples()
      .then((rs) => {
        setRuns(rs);
        setSelectedId(rs[0]?.id ?? null);
      })
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, []);

  const run = runs.find((r) => r.id === selectedId) ?? null;
  const others = useMemo(() => runs.filter((r) => r.id !== run?.id), [runs, run]);
  const compare = runs.find((r) => r.id === compareId && r.id !== run?.id) ?? others.find((r) => r.task === run?.task) ?? others[0] ?? null;

  const metrics = useMemo(() => (run ? computeMetrics(run) : null), [run]);
  const cmpMetrics = useMemo(() => (compare ? computeMetrics(compare) : null), [compare]);
  const smells = useMemo(() => (run ? detectSmells(run) : []), [run]);
  const flagged = useMemo(() => new Set(smells.flatMap((s) => s.stepIds)), [smells]);
  const rows = useMemo(() => (run && compare ? diffRuns(run, compare) : []), [run, compare]);

  const pick = useCallback((id: string) => {
    setSelectedId(id);
    setStepId(null);
  }, []);

  const onFiles = useCallback(async (files: File[]) => {
    setError(null);
    const added: Run[] = [];
    for (const f of files) {
      const res = await importFile(f);
      if (res.ok) added.push(...res.runs);
      else setError(res.error);
    }
    if (added.length) {
      setRuns((prev) => [...prev, ...added.filter((a) => !prev.some((p) => p.id === a.id))]);
      pick(added[0].id);
      setTab("inspect");
    }
  }, [pick]);

  const step = run?.steps.find((s) => s.id === stepId) ?? null;
  const stepIndex = run && step ? run.steps.indexOf(step) : 0;

  return (
    <div className="shell">
      <RunList
        runs={runs}
        selectedId={run?.id ?? null}
        compareId={compare?.id ?? null}
        tab={tab}
        error={error}
        onPick={pick}
        onFiles={(f) => void onFiles(f)}
        onRemove={(id) => setRuns((rs) => rs.filter((r) => r.id !== id))}
      />
      <main>
        <header className="hero">
          <h1>
            <span className="mark" />
            {COPY.title}
          </h1>
          <p className="tagline">{COPY.tagline}</p>
          <p className="muted">{COPY.lede}</p>
          <p className="muted small">{COPY.privacy}</p>
        </header>

        {loading ? <p className="muted">{COPY.loading}</p> : null}
        {!loading && !run ? <p className="muted">{COPY.empty}</p> : null}

        {run && metrics ? (
          <>
            <div className="tabs" role="tablist">
              {(Object.keys(COPY.tabs) as Tab[]).map((t) => (
                <button key={t} type="button" role="tab" aria-selected={tab === t} className={tab === t ? "on" : ""} onClick={() => setTab(t)}>
                  {COPY.tabs[t]}
                </button>
              ))}
            </div>
            <h2 className="runtitle">{run.title}</h2>
            {run.note ? <p className="muted small">{run.note}</p> : null}

            {tab === "inspect" ? (
              <>
                <MetricsBar metrics={metrics} />
                <Panel title={COPY.panels.timeline} aside={<span className="legend-inline"><i className="llm" />model <i className="tool" />tool <i className="err" />error</span>}>
                  <Timeline run={run} selectedId={stepId} flaggedIds={flagged} onSelect={setStepId} />
                </Panel>
                <div className="grid2">
                  <Panel title={COPY.panels.smells} aside={<span className="count">{smells.length}</span>}>
                    <SmellsPanel smells={smells} onJump={setStepId} />
                  </Panel>
                  <Panel title={COPY.panels.context}>
                    <ContextChart run={run} selectedId={stepId} onSelect={setStepId} />
                  </Panel>
                </div>
                <Panel title={COPY.panels.detail}>
                  <StepDetail step={step} index={stepIndex} />
                </Panel>
              </>
            ) : compare && cmpMetrics ? (
              <>
                <label className="cmp-pick">
                  {COPY.compareWith}
                  <select value={compare.id} onChange={(e) => setCompareId(e.target.value)}>
                    {others.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.title} ({r.model})
                      </option>
                    ))}
                  </select>
                </label>
                <div className="cmp-metrics">
                  <MetricsBar metrics={metrics} />
                  <MetricsBar metrics={cmpMetrics} baseline={metrics} />
                </div>
                <Panel title={COPY.panels.diff}>
                  <DiffView
                    a={run}
                    b={compare}
                    rows={rows}
                    divergence={divergenceIndex(rows)}
                    onSelect={(runId, sId) => {
                      pick(runId);
                      setStepId(sId);
                      setTab("inspect");
                    }}
                  />
                </Panel>
              </>
            ) : (
              <p className="muted">Load a second run to compare.</p>
            )}
          </>
        ) : null}
        <footer>
          <p>{COPY.sampleNote}</p>
          <p>{COPY.footer}</p>
        </footer>
      </main>
    </div>
  );
}
