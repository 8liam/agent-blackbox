export const THRESHOLDS = {
  repeatMin: 2,
  retryChain: 3,
  retryWindow: 4,
  slowFactor: 3,
  slowMinMs: 5000,
  bigResultChars: 20_000,
  contextGrowthFactor: 3,
  contextMinTokens: 20_000,
} as const;

export const SMELL_TEXT = {
  repeat: "Repeated identical call",
  retry: "Retry loop after errors",
  slow: "Slow tool call",
  bigResult: "Huge tool result",
  context: "Context bloat",
} as const;
