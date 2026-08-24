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
  bug: "#f87171",
  feature_request: "#a78bfa",
  ux_ui: "#fbbf24",
  performance: "#f472b6",
  pricing: "#2dd4bf",
  documentation: "#818cf8",
  support: "#4ade80",
  other: "#94a3b8",
};

export const SENTIMENT_LABELS: Record<Sentiment, string> = {
  positive: "Positive",
  neutral: "Neutral",
  negative: "Negative",
};

export const SENTIMENT_COLORS: Record<Sentiment, string> = {
  positive: "#4ade80",
  neutral: "#fbbf24",
  negative: "#f87171",
};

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
  apiKey: string;
  model: string;
}

export const MODELS = [
  { id: "gpt-4o-mini", label: "gpt-4o-mini", priceIn: 0.15, priceOut: 0.6 },
  { id: "gpt-4o", label: "gpt-4o", priceIn: 2.5, priceOut: 10 },
] as const;

export function modelPricing(model: string): { priceIn: number; priceOut: number } {
  return MODELS.find((m) => m.id === model) ?? MODELS[0];
}
