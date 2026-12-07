import { useState } from "react";
import { fmtMs, fmtTokens } from "../../lib/analysis/metrics";
import type { StepDetailProps } from "./step-detail.types";

const PREVIEW_CHARS = 4000;

export function StepDetail({ step, index }: StepDetailProps) {
  const [full, setFull] = useState(false);
  if (!step) return <p className="muted">Click a bar in the timeline to inspect a step.</p>;
  if (step.kind === "user")
    return (
      <div className="detail">
        <h3>#{index} user</h3>
        <pre>{step.text}</pre>
      </div>
    );
  if (step.kind === "llm")
    return (
      <div className="detail">
        <h3>
          #{index} model call <span className="muted">{step.model}</span>
        </h3>
        <p className="kv">
          {fmtMs(step.dur)} · in {fmtTokens(step.inTokens + step.cacheReadTokens)} ({fmtTokens(step.cacheReadTokens)} cached) · out {fmtTokens(step.outTokens)}
        </p>
        <pre>{step.text || "(no text, tool use only)"}</pre>
      </div>
    );
  const shown = full || step.result.length <= PREVIEW_CHARS ? step.result : `${step.result.slice(0, PREVIEW_CHARS)}\n…`;
  return (
    <div className="detail">
      <h3>
        #{index} {step.name} {step.isError ? <span className="tag err">error</span> : null}
      </h3>
      <p className="kv">{fmtMs(step.dur)} · result {step.result.length.toLocaleString()} chars</p>
      <h4>arguments</h4>
      <pre>{JSON.stringify(step.args, null, 2)}</pre>
      <h4>result</h4>
      <pre>{shown || "(empty)"}</pre>
      {step.result.length > PREVIEW_CHARS ? (
        <button type="button" className="link" onClick={() => setFull((v) => !v)}>
          {full ? "show less" : `show all ${step.result.length.toLocaleString()} chars`}
        </button>
      ) : null}
    </div>
  );
}
