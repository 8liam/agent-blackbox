import { SAMPLES_INDEX_URL } from "../trace/trace.config";
import { runSchema, samplesIndexSchema } from "../trace/trace.schema";
import type { Run } from "../trace/trace.types";

async function getJson(url: string): Promise<unknown> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`GET ${url}: ${res.status}`);
  return res.json();
}

export async function loadSamples(): Promise<Run[]> {
  const index = samplesIndexSchema.parse(await getJson(SAMPLES_INDEX_URL));
  return Promise.all(index.runs.map(async (r) => runSchema.parse(await getJson(`/samples/${r.file}`))));
}
