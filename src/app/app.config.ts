export const COPY = {
  title: "blackbox",
  tagline: "A flight recorder for LLM agent runs.",
  lede: "Load a trace and see where the time, tokens and retries went. Spot loops, bloated context and wasted calls, then diff two runs to find the exact step where they diverged.",
  privacy: "Everything is parsed and analysed in your browser. Traces never leave the page.",
  sampleNote: "Sample runs are synthetic scenarios for demo purposes, not recordings of real agents.",
  loading: "Loading sample runs…",
  empty: "No runs loaded.",
  tabs: { inspect: "Inspect", compare: "Compare" },
  panels: {
    timeline: "Timeline",
    smells: "Agent smells",
    context: "Context size per model call",
    detail: "Step detail",
    diff: "Tool call diff",
  },
  compareWith: "Compare with",
  footer: "Cost estimates use rough list prices set in src/lib/trace/trace.config.ts. Timing for Claude Code transcripts is estimated from message timestamps.",
} as const;
