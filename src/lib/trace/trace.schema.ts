import { z } from "zod";

const base = { id: z.string(), t0: z.number(), dur: z.number() };

export const userStepSchema = z.object({ ...base, kind: z.literal("user"), text: z.string() });

export const llmStepSchema = z.object({
  ...base,
  kind: z.literal("llm"),
  model: z.string(),
  inTokens: z.number(),
  outTokens: z.number(),
  cacheReadTokens: z.number().default(0),
  text: z.string(),
});

export const toolStepSchema = z.object({
  ...base,
  kind: z.literal("tool"),
  name: z.string(),
  args: z.unknown(),
  result: z.string(),
  isError: z.boolean().default(false),
});

export const stepSchema = z.discriminatedUnion("kind", [userStepSchema, llmStepSchema, toolStepSchema]);

export const runSchema = z.object({
  id: z.string(),
  title: z.string(),
  task: z.string(),
  model: z.string(),
  source: z.enum(["sample", "upload"]),
  note: z.string().optional(),
  forkOf: z.object({ runId: z.string(), stepIndex: z.number() }).optional(),
  steps: z.array(stepSchema),
});

export const runsFileSchema = z.union([runSchema, z.array(runSchema)]);

export const samplesIndexSchema = z.object({
  runs: z.array(z.object({ id: z.string(), file: z.string() })),
});
