export const STEP_KIND = { user: "user", llm: "llm", tool: "tool" } as const;

export const IMPORT_LIMITS = {
  maxFileBytes: 60 * 1024 * 1024,
  maxResultChars: 200_000,
  titleChars: 80,
} as const;

/** USD per million tokens. Rough list prices for estimates, editable here. */
export const PRICES_PER_MTOK = {
  default: { input: 3, output: 15, cacheRead: 0.3 },
  haiku: { input: 1, output: 5, cacheRead: 0.1 },
  sonnet: { input: 3, output: 15, cacheRead: 0.3 },
  opus: { input: 5, output: 25, cacheRead: 0.5 },
} as const;

export const MODEL_FAMILIES = ["haiku", "sonnet", "opus"] as const;
export const SAMPLES_INDEX_URL = "/samples/index.json";
