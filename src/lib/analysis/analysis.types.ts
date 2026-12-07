import type { SMELL_TEXT } from "./analysis.config";

export type SmellKind = keyof typeof SMELL_TEXT;
export type Severity = "high" | "medium" | "low";

export interface Smell {
  kind: SmellKind;
  severity: Severity;
  title: string;
  detail: string;
  stepIds: string[];
}

export interface Metrics {
  wallMs: number;
  llmCalls: number;
  toolCalls: number;
  toolErrors: number;
  inTokens: number;
  cacheReadTokens: number;
  outTokens: number;
  costUsd: number;
  toolMs: number;
  llmMs: number;
}

export type RowKind = "same" | "changed" | "onlyA" | "onlyB";

export interface DiffRow {
  kind: RowKind;
  a?: import("../trace/trace.types").ToolStep;
  b?: import("../trace/trace.types").ToolStep;
}
