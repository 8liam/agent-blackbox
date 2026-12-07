import type { Step } from "../../lib/trace/trace.types";

export interface StepDetailProps {
  step: Step | null;
  index: number;
}
