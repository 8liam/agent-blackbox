import type { z } from "zod";
import type { llmStepSchema, runSchema, stepSchema, toolStepSchema, userStepSchema } from "./trace.schema";

export type UserStep = z.infer<typeof userStepSchema>;
export type LlmStep = z.infer<typeof llmStepSchema>;
export type ToolStep = z.infer<typeof toolStepSchema>;
export type Step = z.infer<typeof stepSchema>;
export type Run = z.infer<typeof runSchema>;

export type ImportResult = { ok: true; runs: Run[] } | { ok: false; error: string };
