import type { Run } from "../../lib/trace/trace.types";

export interface ContextChartProps {
  run: Run;
  selectedId: string | null;
  onSelect: (id: string) => void;
}
