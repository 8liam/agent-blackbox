import type { Smell } from "../../lib/analysis/analysis.types";

export interface SmellsPanelProps {
  smells: Smell[];
  onJump: (stepId: string) => void;
}
