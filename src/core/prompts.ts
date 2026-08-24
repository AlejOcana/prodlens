/** Versioned prompts + Zod output validation.
 *
 * v2 change: classification and sentiment are merged into a single
 * per-item call (`itemAnalysis`) — halves API calls and cost per run.
 */
import { z } from "zod";

const ItemAnalysisSchema = z.object({
  category: z.enum([
    "bug",
    "feature_request",
    "ux_ui",
    "performance",
    "pricing",
    "documentation",
    "support",
    "other",
  ]),
  confidence: z.number().min(0).max(1),
  sentiment: z.enum(["positive", "neutral", "negative"]),
  score: z.number().min(0).max(1),
  reason: z.string().max(240),
});

const PainPointSchema = z.object({
  topic: z.string().max(100),
  frequency: z.number().min(1),
  evidence: z.string().max(300),
});

const PainPointsSchema = z.object({
  pain_points: z.array(PainPointSchema).max(6),
});

const RecommendationSchema = z.object({
  action: z.string().max(160),
  priority: z.enum(["high", "medium", "low"]),
  justification: z.string().max(220),
});

const RecommendationsSchema = z.object({
  recommendations: z.array(RecommendationSchema).max(5),
});

const SummarySchema = z.object({
  summary: z.string().min(30).max(600),
});

export type PromptKey = "itemAnalysis" | "pain_points" | "recommendations" | "summary";

export interface PromptSpec {
  version: number;
  changelog: string;
  prompt: string;
}

export const PROMPTS: Record<PromptKey, PromptSpec> = {
  itemAnalysis: {
    version: 2,
    changelog: "v2 — merged classification + sentiment into one call (−50% cost per item).",
    prompt: `You are a precise product-feedback analyzer. Analyze the user feedback below.

Respond ONLY with valid JSON, no markdown:
{
  "category": one of ["bug","feature_request","ux_ui","performance","pricing","documentation","support","other"],
  "confidence": 0.0-1.0 (how sure you are about the category),
  "sentiment": one of ["positive","neutral","negative"],
  "score": 0.0-1.0 (1 = very positive, 0 = very negative),
  "reason": "max 20 words explaining the classification"
}

Definitions:
- bug: error, crash, malfunction, data loss
- feature_request: asks for something new
- ux_ui: design, layout, navigation, visual experience
- performance: slowness, load times, lag
- pricing: price, value, billing
- documentation: missing or wrong docs
- support: support-team experience
- other: none of the above`,
  },
  pain_points: {
    version: 2,
    changelog: "v2 — stricter evidence quoting, max 6 topics.",
    prompt: `From the following user feedback items, extract the main pain points (max 6).

Each pain point: {"topic": "short label", "frequency": <number of items mentioning it>, "evidence": "shortest direct quote that proves it"}

Rank by frequency descending. Respond ONLY with valid JSON:
{"pain_points": [...]}`,
  },
  recommendations: {
    version: 2,
    changelog: "v2 — priorities must cite frequency data.",
    prompt: `Based on these feedback analysis results, generate product recommendations (max 5).

Each: {"action": "imperative, specific", "priority": "high"|"medium"|"low", "justification": "cite the data (frequency/sentiment)"}

High priority = frequent pain affecting core workflows. Respond ONLY with valid JSON:
{"recommendations": [...]}`,
  },
  summary: {
    version: 2,
    changelog: "v2 — facts only, 2-4 sentences.",
    prompt: `Write an executive summary (2-4 sentences) of this feedback analysis: overall sentiment, main themes, and the single most urgent action.

Facts only, no adjectives like "great" or "terrible". Respond ONLY with valid JSON:
{"summary": "..."}`,
  },
};

export type ItemAnalysisOutput = z.infer<typeof ItemAnalysisSchema>;
export type PainPointsOutput = z.infer<typeof PainPointsSchema>;
export type RecommendationsOutput = z.infer<typeof RecommendationsSchema>;
export type SummaryOutput = z.infer<typeof SummarySchema>;

const SCHEMAS = {
  itemAnalysis: ItemAnalysisSchema,
  pain_points: PainPointsSchema,
  recommendations: RecommendationsSchema,
  summary: SummarySchema,
} as const;

export type OutputOf<K extends PromptKey> = z.infer<(typeof SCHEMAS)[K]>;

/** Strip markdown fences and extract the first JSON object from an LLM response. */
export function extractJson(raw: string): unknown {
  const cleaned = raw
    .replace(/```json\s*/gi, "")
    .replace(/```\s*/g, "")
    .trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(cleaned.slice(start, end + 1)) as unknown;
  } catch {
    return null;
  }
}

/** Validate raw LLM output against the schema for a prompt key. Returns null when invalid. */
export function validateOutput<K extends PromptKey>(key: K, raw: string): OutputOf<K> | null {
  const parsed = SCHEMAS[key].safeParse(extractJson(raw));
  return parsed.success ? (parsed.data as OutputOf<K>) : null;
}
