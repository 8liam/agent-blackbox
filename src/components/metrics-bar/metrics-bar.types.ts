import type { Metrics } from "../../lib/analysis/analysis.types";

export interface MetricsBarProps {
  metrics: Metrics;
  baseline?: Metrics;
}
