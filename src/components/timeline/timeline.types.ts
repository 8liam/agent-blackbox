import type { Run } from "../../lib/trace/trace.types";

export interface TimelineProps {
  run: Run;
  selectedId: string | null;
  flaggedIds: ReadonlySet<string>;
  onSelect: (id: string) => void;
}
