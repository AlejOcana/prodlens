/** LLM clients: OpenCode Zen (default, free models) and OpenAI. */
import { PROVIDERS, ZEN_FALLBACK_MODELS } from "./types";
import type { ModelInfo, ProviderId } from "./types";
import { PROMPTS, validateOutput, type OutputOf, type PromptKey } from "./prompts";

export interface LlmConfig {
  provider: ProviderId;
  apiKey: string;
  model: string;
}

export class LlmError extends Error {}

async function callLLM(cfg: LlmConfig, prompt: string, maxTokens: number, timeoutMs: number): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const endpoint = PROVIDERS[cfg.provider].endpoint;
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (cfg.apiKey) headers.Authorization = `Bearer ${cfg.apiKey}`;
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      signal: controller.signal,
      headers,
      body: JSON.stringify({
        model: cfg.model,
        messages: [
          { role: "system", content: "You are a precise product-feedback analysis engine. Always answer with valid JSON only." },
          { role: "user", content: prompt },
        ],
        temperature: 0.1,
        max_tokens: maxTokens,
      }),
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new LlmError(`${PROVIDERS[cfg.provider].label} API ${res.status}: ${body.slice(0, 140)}`);
    }
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const content = data.choices?.[0]?.message?.content;
    if (!content) throw new LlmError("Empty response from provider");
    return content;
  } finally {
    clearTimeout(timer);
  }
}

/** Call + validate with one retry on validation failure. Throws LlmError if still invalid. */
export async function callValidated<K extends PromptKey>(
  cfg: LlmConfig,
  key: K,
  payload: string,
  maxTokens: number,
  timeoutMs = 30_000,
): Promise<OutputOf<K> | null> {
  const spec = PROMPTS[key];
  const userMessage = `${spec.prompt}\n\n---\n${payload}`;
  let raw = await callLLM(cfg, userMessage, maxTokens, timeoutMs);
  let parsed = validateOutput(key, raw);
  if (!parsed) {
    // one corrective retry — models occasionally wrap JSON in prose
    raw = await callLLM(cfg, `${userMessage}\n\nREMINDER: answer with the JSON object only, nothing else.`, maxTokens, timeoutMs);
    parsed = validateOutput(key, raw);
  }
  if (!parsed) throw new LlmError(`Output failed ${key} schema validation (v${spec.version})`);
  return parsed;
}

interface ZenModelRaw {
  id?: string;
  pricing?: { input?: number | string; output?: number | string };
}

function toModelInfo(m: ZenModelRaw): ModelInfo {
  const id = m.id ?? "";
  const num = (v: number | string | undefined): number =>
    typeof v === "number" ? v : typeof v === "string" && !Number.isNaN(Number(v)) ? Number(v) : -1;
  const inP = num(m.pricing?.input);
  const outP = num(m.pricing?.output);
  const free = id.includes("free") || inP === 0 || outP === 0;
  return {
    id,
    label: free ? `${id} — free` : id,
    priceIn: free ? 0 : inP > 0 ? inP : 0,
    priceOut: free ? 0 : outP > 0 ? outP : 0,
  };
}

/** Live catalog from OpenCode Zen. Falls back to the static free list on failure. */
export async function fetchZenModels(): Promise<ModelInfo[]> {
  try {
    const res = await fetch("https://opencode.ai/zen/v1/models");
    if (!res.ok) throw new LlmError(`models ${res.status}`);
    const data = (await res.json()) as { data?: ZenModelRaw[]; models?: ZenModelRaw[] };
    const arr = data.data ?? data.models ?? [];
    const models = arr
      .filter((m) => typeof m.id === "string" && m.id.length > 0)
      .map(toModelInfo)
      .sort((a, b) => {
        const af = a.label.includes("free") ? 0 : 1;
        const bf = b.label.includes("free") ? 0 : 1;
        return af - bf || a.id.localeCompare(b.id);
      });
    return models.length > 0 ? models : ZEN_FALLBACK_MODELS;
  } catch {
    return ZEN_FALLBACK_MODELS;
  }
}
