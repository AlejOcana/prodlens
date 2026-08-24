/** Domain types — ProdLens v2 */

export type FeedbackSource = "review" | "ticket" | "nps" | "support" | "other";

export interface FeedbackItem {
  id: string;
  content: string;
  source: FeedbackSource;
  createdAt: string;
}

export type FeedbackCategory =
  | "bug"
  | "feature_request"
  | "ux_ui"
  | "performance"
  | "pricing"
  | "documentation"
  | "support"
  | "other";

export type Sentiment = "positive" | "neutral" | "negative";

export const CATEGORY_LABELS: Record<FeedbackCategory, string> = {
  bug: "Bug",
  feature_request: "Feature",
  ux_ui: "UX/UI",
  performance: "Performance",
  pricing: "Pricing",
  documentation: "Docs",
  support: "Support",
  other: "Other",
};

export const CATEGORY_COLORS: Record<FeedbackCategory, string> = {
  bug: "var(--cat-bug)",
  feature_request: "var(--cat-feature)",
  ux_ui: "var(--cat-ux_ui)",
  performance: "var(--cat-performance)",
  pricing: "var(--cat-pricing)",
  documentation: "var(--cat-documentation)",
  support: "var(--cat-support)",
  other: "var(--cat-other)",
};

export const SENTIMENT_LABELS: Record<Sentiment, string> = {
  positive: "Positive",
  neutral: "Neutral",
  negative: "Negative",
};

export const SENTIMENT_COLORS: Record<Sentiment, string> = {
  positive: "var(--sent-positive)",
  neutral: "var(--sent-neutral)",
  negative: "var(--sent-negative)",
};

/* ---------- LLM providers ---------- */

export type ProviderId = "opencode-zen" | "openai";

export interface ProviderInfo {
  id: ProviderId;
  label: string;
  endpoint: string;
  needsKey: boolean;
  note: string;
}

export const PROVIDERS: Record<ProviderId, ProviderInfo> = {
  "opencode-zen": {
    id: "opencode-zen",
    label: "OpenCode Zen",
    endpoint: "https://opencode.ai/zen/v1/chat/completions",
    needsKey: true,
    note: "Free models — requires a free API key from opencode.ai/auth (no billing).",
  },
  openai: {
    id: "openai",
    label: "OpenAI",
    endpoint: "https://api.openai.com/v1/chat/completions",
    needsKey: true,
    note: "Requires your own API key (stored only in this browser).",
  },
};

export interface ModelInfo {
  id: string;
  label: string;
  priceIn: number; // USD per 1M input tokens
  priceOut: number; // USD per 1M output tokens
}

/** Used when the live /models fetch is unavailable. */
export const ZEN_FALLBACK_MODELS: ModelInfo[] = [
  { id: "big-pickle", label: "Big Pickle — free", priceIn: 0, priceOut: 0 },
  { id: "nemotron-3-ultra-free", label: "Nemotron 3 Ultra — free", priceIn: 0, priceOut: 0 },
  { id: "deepseek-v4-flash-free", label: "DeepSeek V4 Flash — free", priceIn: 0, priceOut: 0 },
  { id: "mimo-v2.5-free", label: "MiMo-V2.5 — free", priceIn: 0, priceOut: 0 },
  { id: "hy3-free", label: "Hy3 — free", priceIn: 0, priceOut: 0 },
];

export const OPENAI_MODELS: ModelInfo[] = [
  { id: "gpt-4o-mini", label: "gpt-4o-mini — $0.15/$0.60 per 1M", priceIn: 0.15, priceOut: 0.6 },
  { id: "gpt-4o", label: "gpt-4o — $2.50/$10 per 1M", priceIn: 2.5, priceOut: 10 },
];

export function isFreeModel(model: string): boolean {
  return model.includes("free") || model === "big-pickle";
}

export function modelPricing(provider: ProviderId, model: string): { priceIn: number; priceOut: number } {
  if (provider === "opencode-zen") {
    if (isFreeModel(model)) return { priceIn: 0, priceOut: 0 };
    const known = OPENAI_MODELS.find((m) => m.id === model);
    return known ? { priceIn: known.priceIn, priceOut: known.priceOut } : { priceIn: 0, priceOut: 0 };
  }
  const known = OPENAI_MODELS.find((m) => m.id === model);
  return known ? { priceIn: known.priceIn, priceOut: known.priceOut } : { priceIn: 0, priceOut: 0 };
}

/** Result of analyzing a single feedback item (one LLM call in live mode). */
export interface ItemAnalysis {
  category: FeedbackCategory;
  categoryConfidence: number;
  sentiment: Sentiment;
  sentimentScore: number;
  reason: string;
  /** true when the LLM output failed validation and the heuristic engine answered instead */
  degraded: boolean;
}

export type ItemStatus = "queued" | "analyzing" | "done" | "failed";

export interface AnalyzedItem {
  item: FeedbackItem;
  status: ItemStatus;
  analysis?: ItemAnalysis;
}

export interface PainPoint {
  topic: string;
  frequency: number;
  evidence: string;
}

export interface Recommendation {
  action: string;
  priority: "high" | "medium" | "low";
  justification: string;
}

export interface BatchInsights {
  summary: string;
  painPoints: PainPoint[];
  recommendations: Recommendation[];
}

export interface RunMetrics {
  apiCalls: number;
  cacheHits: number;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  latencyMs: number;
  degraded: number;
  estimatedCostUsd: number;
}

export type RunPhase = "idle" | "items" | "pain_points" | "recommendations" | "summary" | "done";

export interface AnalysisRun {
  id: string;
  createdAt: string;
  model: string;
  mode: "live" | "demo";
  status: "running" | "completed" | "failed";
  phase: RunPhase;
  items: AnalyzedItem[];
  insights?: BatchInsights;
  metrics: RunMetrics;
  durationMs: number;
}

export interface Settings {
  provider: ProviderId;
  apiKey: string;
  model: string;
}
