import type { Run } from "../../lib/trace/trace.types";

export interface RunListProps {
  runs: Run[];
  selectedId: string | null;
  compareId: string | null;
  tab: "inspect" | "compare";
  error: string | null;
  onPick: (id: string) => void;
  onFiles: (files: File[]) => void;
  onRemove: (id: string) => void;
}
