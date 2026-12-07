import type { DiffRow } from "../../lib/analysis/analysis.types";
import type { Run } from "../../lib/trace/trace.types";

export interface DiffViewProps {
  a: Run;
  b: Run;
  rows: DiffRow[];
  divergence: number;
  onSelect: (runId: string, stepId: string) => void;
}
