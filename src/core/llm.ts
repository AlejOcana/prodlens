/** OpenAI chat-completions client with timeout, JSON extraction and Zod validation. */
import { PROMPTS, validateOutput, type OutputOf, type PromptKey } from "./prompts";

export interface LlmConfig {
  apiKey: string;
  model: string;
}

export class LlmError extends Error {}

async function callOpenAI(cfg: LlmConfig, prompt: string, maxTokens: number, timeoutMs: number): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cfg.apiKey}`,
      },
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
      throw new LlmError(`OpenAI API ${res.status}: ${body.slice(0, 140)}`);
    }
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const content = data.choices?.[0]?.message?.content;
    if (!content) throw new LlmError("Empty response from OpenAI");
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
  let raw = await callOpenAI(cfg, userMessage, maxTokens, timeoutMs);
  let parsed = validateOutput(key, raw);
  if (!parsed) {
    // one corrective retry — models occasionally wrap JSON in prose
    raw = await callOpenAI(cfg, `${userMessage}\n\nREMINDER: answer with the JSON object only, nothing else.`, maxTokens, timeoutMs);
    parsed = validateOutput(key, raw);
  }
  if (!parsed) throw new LlmError(`Output failed ${key} schema validation (v${spec.version})`);
  return parsed;
}
