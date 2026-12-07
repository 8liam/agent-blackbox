/**
 * Generates synthetic sample runs. These are hand-scripted scenarios with seeded
 * jitter, not recordings of real agents. They exist to demo the viewer.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

interface Beat {
  tool: string;
  args: Record<string, unknown>;
  result: string;
  ms: number;
  error?: boolean;
  say: string;
}

interface Scenario {
  id: string;
  title: string;
  task: string;
  model: string;
  prompt: string;
  note: string;
  forkOf?: { runId: string; stepIndex: number };
  beats: Beat[];
  final: string;
  baseContext: number;
}

const here = dirname(fileURLToPath(import.meta.url));
const outDir = join(here, "..", "public", "samples");

function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

const bigLog = (lines: number, msg: string): string =>
  Array.from({ length: lines }, (_, i) => `[${String(i).padStart(4, "0")}] ${msg} (${(i * 37) % 101}ms)`).join("\n");

const testFail = (n: number): string =>
  `FAIL src/payments/retry.test.ts\n  retryWithBackoff\n    x retries 3 times then gives up (5012 ms)\n\n  Expected: 3\n  Received: 2\n\n    at Object.<anonymous> (src/payments/retry.test.ts:41:23)\n\nTests: ${n} failed, 14 passed, ${14 + n} total\n` + bigLog(40, "jest worker heartbeat");
const testPass = "PASS src/payments/retry.test.ts\nTests: 15 passed, 15 total\nTime: 4.8 s";

const retrySrc = `export async function retryWithBackoff<T>(fn: () => Promise<T>, attempts = 3): Promise<T> {
  let lastErr: unknown;
  for (let i = 0; i < attempts - 1; i++) {
    try { return await fn(); } catch (e) { lastErr = e; await sleep(2 ** i * 100); }
  }
  throw lastErr;
}`;

const scenarios: Scenario[] = [
  {
    id: "flaky-naive",
    title: "Fix flaky retry test (naive)",
    task: "Fix flaky payments retry test",
    model: "claude-sonnet-5-5",
    prompt: "The test in src/payments/retry.test.ts fails intermittently in CI. Find the cause and fix it.",
    note: "Synthetic. Reruns the suite without changing anything, then retries a failing edit.",
    baseContext: 2400,
    beats: [
      { tool: "bash", args: { command: "npm test -- retry" }, result: testFail(1), ms: 18400, error: true, say: "Running the test first to see the failure." },
      { tool: "bash", args: { command: "npm test -- retry" }, result: testFail(1), ms: 17900, error: true, say: "Let me run it again to check whether it is flaky." },
      { tool: "read_file", args: { path: "src/payments/retry.ts" }, result: retrySrc, ms: 140, say: "Reading the implementation." },
      { tool: "read_file", args: { path: "src/payments/retry.test.ts" }, result: bigLog(220, "test fixture line"), ms: 160, say: "Now the test file." },
      { tool: "bash", args: { command: "npm test -- retry" }, result: testFail(1), ms: 18100, error: true, say: "One more run to confirm." },
      { tool: "edit_file", args: { path: "src/payments/retry.ts", old: "attempts - 1", new: "attempts" }, result: "Edited src/payments/retry.ts", ms: 90, say: "The loop runs attempts - 1 times. Fixing the off-by-one." },
      { tool: "bash", args: { command: "npm test -- retry" }, result: "TypeError: sleep is not defined\n" + bigLog(30, "stack frame"), ms: 6200, error: true, say: "Checking the fix." },
      { tool: "edit_file", args: { path: "src/payments/retry.ts", old: "await sleep(", new: "await new Promise(r => setTimeout(r, " }, result: "Edited src/payments/retry.ts", ms: 80, say: "sleep is missing. Inlining a timer." },
      { tool: "bash", args: { command: "npm test -- retry" }, result: "SyntaxError: Unexpected token ')'\n" + bigLog(25, "stack frame"), ms: 5900, error: true, say: "Running again." },
      { tool: "edit_file", args: { path: "src/payments/retry.ts", old: "setTimeout(r, 2 ** i * 100)", new: "setTimeout(r, 2 ** i * 100))" }, result: "Edited src/payments/retry.ts", ms: 80, say: "Missing a closing paren." },
      { tool: "bash", args: { command: "npm test -- retry" }, result: testPass, ms: 5200, say: "Verifying." },
      { tool: "bash", args: { command: "npm test" }, result: "Tests: 212 passed, 212 total\n" + bigLog(60, "suite ok"), ms: 41000, say: "Running the full suite to make sure nothing else broke." },
    ],
    final: "Fixed the off-by-one in retryWithBackoff. The loop ran attempts - 1 times. All 212 tests pass.",
  },
  {
    id: "flaky-fork",
    title: "Fix flaky retry test (forked after first failure)",
    task: "Fix flaky payments retry test",
    model: "claude-opus-5-5",
    prompt: "The test in src/payments/retry.test.ts fails intermittently in CI. Find the cause and fix it.",
    note: "Synthetic. Forked from the naive run at its first failure and reads the code before touching anything.",
    forkOf: { runId: "flaky-naive", stepIndex: 2 },
    baseContext: 2400,
    beats: [
      { tool: "bash", args: { command: "npm test -- retry" }, result: testFail(1), ms: 18200, error: true, say: "Running the test first to see the failure." },
      { tool: "grep", args: { pattern: "attempts", path: "src/payments" }, result: "src/payments/retry.ts:1: attempts = 3\nsrc/payments/retry.ts:3: i < attempts - 1", ms: 120, say: "The test expects 3 tries and gets 2. Searching where attempts is used." },
      { tool: "read_file", args: { path: "src/payments/retry.ts" }, result: retrySrc, ms: 140, say: "Off-by-one in the loop bound, and sleep needs an import." },
      { tool: "edit_file", args: { path: "src/payments/retry.ts", old: "attempts - 1", new: "attempts" }, result: "Edited src/payments/retry.ts", ms: 90, say: "Fixing the bound." },
      { tool: "bash", args: { command: "npm test -- retry" }, result: testPass, ms: 5100, say: "Verifying." },
    ],
    final: "Fixed the off-by-one in retryWithBackoff. Targeted test passes.",
  },
  {
    id: "incident-loop",
    title: "Summarize Q3 incident reports (search loop)",
    task: "Summarize Q3 incident reports",
    model: "claude-sonnet-5-5",
    prompt: "Summarize the three biggest Q3 outages and their root causes from our incident docs.",
    note: "Synthetic. Keeps pulling the same huge document back into context.",
    baseContext: 3100,
    beats: [
      { tool: "search_docs", args: { query: "Q3 incident report outage" }, result: "1. INC-2041 Payments outage (Aug 12)\n2. INC-2057 Login latency (Sep 3)\n3. INC-2063 Data pipeline stall (Sep 21)\n4. INC-2019 Cache eviction storm (Jul 8)", ms: 900, say: "Searching the incident docs." },
      { tool: "fetch_doc", args: { id: "INC-2041" }, result: bigLog(700, "timeline entry for INC-2041 payments outage root cause analysis"), ms: 7400, say: "Opening the first incident." },
      { tool: "fetch_doc", args: { id: "INC-2057" }, result: bigLog(650, "timeline entry for INC-2057 login latency"), ms: 6900, say: "Next one." },
      { tool: "search_docs", args: { query: "Q3 incident report outage" }, result: "1. INC-2041 Payments outage (Aug 12)\n2. INC-2057 Login latency (Sep 3)\n3. INC-2063 Data pipeline stall (Sep 21)\n4. INC-2019 Cache eviction storm (Jul 8)", ms: 880, say: "Checking that I have the biggest three." },
      { tool: "fetch_doc", args: { id: "INC-2041" }, result: bigLog(700, "timeline entry for INC-2041 payments outage root cause analysis"), ms: 7300, say: "Re-checking the root cause of the first incident." },
      { tool: "fetch_doc", args: { id: "INC-2063" }, result: bigLog(720, "timeline entry for INC-2063 data pipeline stall"), ms: 8100, say: "Third incident." },
      { tool: "fetch_doc", args: { id: "INC-2057" }, result: bigLog(650, "timeline entry for INC-2057 login latency"), ms: 7000, say: "Confirming the login latency cause." },
    ],
    final: "Top three: INC-2041 (expired TLS cert on the payments gateway), INC-2057 (connection pool exhaustion), INC-2063 (schema change blocked the ingest queue).",
  },
  {
    id: "incident-tight",
    title: "Summarize Q3 incident reports (tight)",
    task: "Summarize Q3 incident reports",
    model: "claude-haiku-5-5",
    prompt: "Summarize the three biggest Q3 outages and their root causes from our incident docs.",
    note: "Synthetic. Searches once, reads each document once.",
    baseContext: 3100,
    beats: [
      { tool: "search_docs", args: { query: "Q3 incident report outage" }, result: "1. INC-2041 Payments outage (Aug 12)\n2. INC-2057 Login latency (Sep 3)\n3. INC-2063 Data pipeline stall (Sep 21)\n4. INC-2019 Cache eviction storm (Jul 8)", ms: 900, say: "Searching the incident docs." },
      { tool: "fetch_doc", args: { id: "INC-2041" }, result: bigLog(700, "timeline entry for INC-2041 payments outage root cause analysis"), ms: 7300, say: "Opening the first incident." },
      { tool: "fetch_doc", args: { id: "INC-2057" }, result: bigLog(650, "timeline entry for INC-2057 login latency"), ms: 6800, say: "Next." },
      { tool: "fetch_doc", args: { id: "INC-2063" }, result: bigLog(720, "timeline entry for INC-2063 data pipeline stall"), ms: 8000, say: "Last one." },
    ],
    final: "Top three: INC-2041 (expired TLS cert), INC-2057 (connection pool exhaustion), INC-2063 (schema change blocked ingest).",
  },
  {
    id: "yaml-clean",
    title: "Migrate settings.json to YAML",
    task: "Migrate settings.json to YAML",
    model: "claude-sonnet-5-5",
    prompt: "Convert config/settings.json to config/settings.yaml and update the loader.",
    note: "Synthetic. A clean run with no smells, for contrast.",
    baseContext: 1800,
    beats: [
      { tool: "read_file", args: { path: "config/settings.json" }, result: '{\n  "port": 8080,\n  "logLevel": "info",\n  "features": { "beta": false }\n}', ms: 90, say: "Reading the current config." },
      { tool: "read_file", args: { path: "src/config/load.ts" }, result: "import fs from 'node:fs';\nexport const load = () => JSON.parse(fs.readFileSync('config/settings.json', 'utf8'));", ms: 100, say: "Reading the loader." },
      { tool: "write_file", args: { path: "config/settings.yaml", content: "port: 8080\nlogLevel: info\nfeatures:\n  beta: false\n" }, result: "Wrote config/settings.yaml", ms: 70, say: "Writing the YAML file." },
      { tool: "edit_file", args: { path: "src/config/load.ts", old: "JSON.parse", new: "YAML.parse" }, result: "Edited src/config/load.ts", ms: 80, say: "Switching the parser." },
      { tool: "bash", args: { command: "npm test -- config" }, result: "PASS src/config/load.test.ts\nTests: 4 passed, 4 total", ms: 3600, say: "Verifying." },
    ],
    final: "Migrated to config/settings.yaml and updated the loader. Tests pass.",
  },
];

function build(sc: Scenario, seed: number): unknown {
  const r = rng(seed);
  const steps: unknown[] = [];
  let t = 0;
  let ctx = sc.baseContext;
  let n = 0;
  const id = (): string => `s${n++}`;
  steps.push({ id: id(), kind: "user", t0: t, dur: 0, text: sc.prompt });
  const llm = (text: string, out: number): void => {
    const dur = Math.round(900 + out * 11 + r() * 700);
    steps.push({ id: id(), kind: "llm", t0: t, dur, model: sc.model, inTokens: Math.round(ctx * 0.15), cacheReadTokens: Math.round(ctx * 0.85), outTokens: out, text });
    t += dur;
    ctx += out;
  };
  for (const b of sc.beats) {
    llm(b.say, Math.round(60 + r() * 120));
    const dur = Math.round(b.ms * (0.9 + r() * 0.2));
    steps.push({ id: id(), kind: "tool", t0: t, dur, name: b.tool, args: b.args, result: b.result, isError: b.error ?? false });
    t += dur;
    ctx += Math.round(b.result.length / 3.6);
  }
  llm(sc.final, Math.round(90 + r() * 90));
  return { id: sc.id, title: sc.title, task: sc.task, model: sc.model, source: "sample", note: sc.note, forkOf: sc.forkOf, steps };
}

mkdirSync(outDir, { recursive: true });
const index = { runs: [] as { id: string; file: string }[] };
scenarios.forEach((sc, i) => {
  const file = `${sc.id}.json`;
  writeFileSync(join(outDir, file), JSON.stringify(build(sc, 1000 + i * 17)));
  index.runs.push({ id: sc.id, file });
});
writeFileSync(join(outDir, "index.json"), JSON.stringify(index));
console.log(`wrote ${scenarios.length} sample runs to ${outDir}`);
