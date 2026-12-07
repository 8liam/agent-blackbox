import { IMPORT_LIMITS } from "./trace.config";
import type { LlmStep, Run, Step, ToolStep } from "./trace.types";

interface RawLine {
  type?: string;
  timestamp?: string;
  isSidechain?: boolean;
  message?: {
    id?: string;
    model?: string;
    content?: unknown;
    usage?: { input_tokens?: number; output_tokens?: number; cache_read_input_tokens?: number; cache_creation_input_tokens?: number };
  };
}

interface Block {
  type?: string;
  text?: string;
  thinking?: string;
  id?: string;
  name?: string;
  input?: unknown;
  tool_use_id?: string;
  content?: unknown;
  is_error?: boolean;
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;

function blocksOf(content: unknown): Block[] {
  if (typeof content === "string") return [{ type: "text", text: content }];
  if (Array.isArray(content)) return content.filter(isRecord) as Block[];
  return [];
}

function flatten(content: unknown): string {
  if (typeof content === "string") return content;
  if (Array.isArray(content))
    return content
      .map((c) => (isRecord(c) && typeof c.text === "string" ? c.text : isRecord(c) ? `[${String(c.type ?? "block")}]` : String(c)))
      .join("\n");
  return content === undefined ? "" : JSON.stringify(content);
}

const clip = (s: string): string => (s.length > IMPORT_LIMITS.maxResultChars ? `${s.slice(0, IMPORT_LIMITS.maxResultChars)}\n[truncated]` : s);

/** Parses a Claude Code session transcript (one JSON object per line). Timing is estimated from message timestamps. */
export function parseClaudeCode(text: string, fileName: string): Run | null {
  const lines: RawLine[] = [];
  for (const raw of text.split("\n")) {
    if (!raw.trim()) continue;
    try {
      const obj: unknown = JSON.parse(raw);
      if (isRecord(obj)) lines.push(obj as RawLine);
    } catch {
      // skip malformed lines
    }
  }
  const convo = lines.filter((l) => (l.type === "user" || l.type === "assistant") && l.message && !l.isSidechain);
  if (convo.length === 0 || !convo.some((l) => l.type === "assistant")) return null;

  const stamps = convo.map((l) => (l.timestamp ? Date.parse(l.timestamp) : Number.NaN));
  const hasTime = stamps.every((s) => Number.isFinite(s));
  const origin = hasTime ? stamps[0] : 0;
  const when = (i: number): number => (hasTime ? stamps[i] - origin : i * 1000);

  const steps: Step[] = [];
  const pending = new Map<string, ToolStep>();
  const llmById = new Map<string, LlmStep>();
  let model = "unknown";
  let prevT = 0;
  let n = 0;
  const id = (): string => `s${n++}`;

  convo.forEach((line, i) => {
    const t = when(i);
    const msg = line.message;
    if (!msg) return;
    const blocks = blocksOf(msg.content);
    if (line.type === "assistant") {
      const key = msg.id ?? `anon-${i}`;
      let llm = llmById.get(key);
      if (!llm) {
        llm = { id: id(), kind: "llm", t0: prevT, dur: Math.max(0, t - prevT), model: msg.model ?? model, inTokens: 0, outTokens: 0, cacheReadTokens: 0, text: "" };
        llmById.set(key, llm);
        steps.push(llm);
      }
      if (msg.model) model = msg.model;
      llm.dur = Math.max(llm.dur, t - llm.t0);
      const u = msg.usage;
      if (u) {
        llm.inTokens = (u.input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0);
        llm.outTokens = Math.max(llm.outTokens, u.output_tokens ?? 0);
        llm.cacheReadTokens = u.cache_read_input_tokens ?? 0;
      }
      for (const b of blocks) {
        if (b.type === "text" && b.text) llm.text += (llm.text ? "\n" : "") + b.text;
        if (b.type === "tool_use" && b.id) {
          const tool: ToolStep = { id: id(), kind: "tool", t0: t, dur: 0, name: b.name ?? "tool", args: b.input ?? {}, result: "", isError: false };
          pending.set(b.id, tool);
          steps.push(tool);
        }
      }
    } else {
      let userText = "";
      for (const b of blocks) {
        if (b.type === "tool_result" && b.tool_use_id) {
          const tool = pending.get(b.tool_use_id);
          if (tool) {
            tool.result = clip(flatten(b.content));
            tool.isError = b.is_error === true;
            tool.dur = Math.max(0, t - tool.t0);
            pending.delete(b.tool_use_id);
          }
        } else if (b.type === "text" && b.text) userText += (userText ? "\n" : "") + b.text;
      }
      if (userText) steps.push({ id: id(), kind: "user", t0: t, dur: 0, text: clip(userText) });
    }
    prevT = t;
  });

  const first = steps.find((s) => s.kind === "user");
  const title = (first?.kind === "user" ? first.text : fileName).replace(/\s+/g, " ").slice(0, IMPORT_LIMITS.titleChars);
  return { id: `upload-${fileName}-${steps.length}`, title, task: "Imported", model, source: "upload", note: "Claude Code transcript. Timing is estimated from message timestamps.", steps };
}
