import { parseClaudeCode } from "./parse-claude-code";
import { IMPORT_LIMITS } from "./trace.config";
import { runsFileSchema } from "./trace.schema";
import type { ImportResult } from "./trace.types";

export async function importFile(file: File): Promise<ImportResult> {
  if (file.size > IMPORT_LIMITS.maxFileBytes) return { ok: false, error: `${file.name} is larger than ${IMPORT_LIMITS.maxFileBytes / 1024 / 1024} MB.` };
  const text = await file.text();
  const trimmed = text.trimStart();
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    try {
      const parsed = runsFileSchema.safeParse(JSON.parse(text));
      if (parsed.success) {
        const runs = (Array.isArray(parsed.data) ? parsed.data : [parsed.data]).map((r) => ({ ...r, source: "upload" as const }));
        return { ok: true, runs };
      }
    } catch {
      // fall through to JSONL
    }
  }
  const run = parseClaudeCode(text, file.name);
  if (run) return { ok: true, runs: [run] };
  return { ok: false, error: `${file.name}: not a Claude Code .jsonl transcript or a blackbox run file.` };
}
