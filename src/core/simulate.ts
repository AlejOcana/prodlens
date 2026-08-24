/** Demo-mode engine: deterministic heuristic analysis.
 *
 * v1 returned three hardcoded responses regardless of input.
 * v2 derives results from the actual content — keyword-scored
 * classification, lexicon-based sentiment, and batch insights
 * aggregated from real per-item results — so the demo behaves
 * like the product, not like a canned loop.
 */
import type {
  BatchInsights,
  FeedbackCategory,
  FeedbackItem,
  ItemAnalysis,
  PainPoint,
  Recommendation,
  Sentiment,
} from "./types";

/** FNV-1a — deterministic pseudo-randomness for stable confidences. */
export function hashUnit(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

const CATEGORY_KEYWORDS: Record<Exclude<FeedbackCategory, "other">, string[]> = {
  bug: ["error", "broken", "crash", "crashes", "fails", "failed", "not working", "doesn't work", "doesn't load", "stopped working", "bug", "invalid", "data loss", "freezes", "stuck", "fails to"],
  feature_request: ["add", "please add", "would love", "wish", "suggest", "feature", "missing", "should have", "it would be", "request", "hope", "integration with", "support for"],
  ux_ui: ["ui", "ux", "design", "layout", "dark mode", "theme", "navigation", "confusing", "cluttered", "button", "menu", "interface", "screen", "dashboard looks", "font", "color"],
  performance: ["slow", "slower", "loading", "loads", "lag", "laggy", "performance", "speed", "takes forever", "timeout", "freezing", "hangs", "latency", "seconds to load"],
  pricing: ["price", "pricing", "expensive", "cheap", "cost", "subscription", "plan", "billing", "pay", "value for money", "refund", "discount"],
  documentation: ["documentation", "docs", "guide", "tutorial", "how to", "no instructions", "unclear instructions", "api reference", "onboarding docs"],
  support: ["support team", "customer service", "response", "ticket", "waited", "no answer", "help desk", "agent", "reply"],
};

const NEGATIVE_WORDS = ["not", "never", "broken", "hate", "terrible", "awful", "frustrating", "frustrated", "annoying", "useless", "worst", "disappointed", "disappointing", "can't", "cannot", "doesn't", "don't", "issue", "problem", "fail", "fails", "failed", "slow", "bug", "crash", "unusable", "ridiculous", "sadly", "unfortunately"];
const POSITIVE_WORDS = ["love", "great", "excellent", "amazing", "awesome", "fantastic", "perfect", "best", "helpful", "easy", "intuitive", "fast", "improved", "thanks", "thank you", "impressed", "recommend", "happy", "good"];

function scoreKeywords(text: string, keywords: string[]): number {
  const lower = text.toLowerCase();
  let score = 0;
  for (const kw of keywords) {
    if (lower.includes(kw)) score += kw.includes(" ") ? 2 : 1;
  }
  return score;
}

export function classify(content: string): { category: FeedbackCategory; confidence: number } {
  let best: FeedbackCategory = "other";
  let bestScore = 0;
  let secondScore = 0;
  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS) as [Exclude<FeedbackCategory, "other">, string[]][]) {
    const s = scoreKeywords(content, keywords);
    if (s > bestScore) {
      secondScore = bestScore;
      bestScore = s;
      best = category;
    } else if (s > secondScore) {
      secondScore = s;
    }
  }
  if (bestScore === 0) return { category: "other", confidence: 0.55 };
  // confidence grows with score margin, bounded 0.62–0.94, jittered deterministically
  const margin = (bestScore - secondScore) / bestScore;
  const jitter = hashUnit(content) * 0.08;
  const confidence = Math.min(0.94, 0.62 + margin * 0.25 + Math.min(bestScore, 5) * 0.04 + jitter);
  return { category: best, confidence: Number(confidence.toFixed(2)) };
}

export function sentimentOf(content: string): { sentiment: Sentiment; score: number } {
  const lower = ` ${content.toLowerCase()} `;
  let neg = 0;
  let pos = 0;
  for (const w of NEGATIVE_WORDS) if (lower.includes(w)) neg++;
  for (const w of POSITIVE_WORDS) if (lower.includes(w)) pos++;
  const exclam = (content.match(/!/g) ?? []).length;
  if (neg > pos) {
    const score = Math.max(0.05, 0.35 - neg * 0.06 + hashUnit(content) * 0.05);
    return { sentiment: "negative", score: Number(score.toFixed(2)) };
  }
  if (pos > neg) {
    const score = Math.min(0.97, 0.68 + pos * 0.06 + hashUnit(content) * 0.05);
    return { sentiment: "positive", score: Number(score.toFixed(2)) };
  }
  const base = exclam > 1 ? 0.42 : 0.5;
  return { sentiment: "neutral", score: Number((base + hashUnit(content) * 0.1).toFixed(2)) };
}

export function analyzeItemSimulated(content: string): ItemAnalysis {
  const { category, confidence } = classify(content);
  const { sentiment, score } = sentimentOf(content);
  const reasons: Record<FeedbackCategory, string> = {
    bug: "Reports a malfunction or failure in an existing flow",
    feature_request: "Asks for new functionality not currently present",
    ux_ui: "References interface, layout or visual experience",
    performance: "Complains about speed or responsiveness",
    pricing: "Discusses price, billing or perceived value",
    documentation: "Points to missing or unclear documentation",
    support: "Describes the support experience",
    other: "Does not match a primary category",
  };
  return {
    category,
    categoryConfidence: confidence,
    sentiment,
    sentimentScore: score,
    reason: reasons[category],
    degraded: false,
  };
}

const TOPIC_BY_CATEGORY: Record<FeedbackCategory, string> = {
  bug: "Broken core functionality",
  feature_request: "Missing capabilities",
  ux_ui: "Interface & navigation friction",
  performance: "Slow performance",
  pricing: "Pricing concerns",
  documentation: "Documentation gaps",
  support: "Support experience",
  other: "Miscellaneous feedback",
};

/** Aggregate real per-item results into batch insights (demo mode). */
export function batchInsightsSimulated(items: FeedbackItem[], analyses: ItemAnalysis[]): BatchInsights {
  const byCategory = new Map<FeedbackCategory, number[]>();
  items.forEach((_, i) => {
    const a = analyses[i];
    if (!a) return;
    const list = byCategory.get(a.category) ?? [];
    list.push(i);
    byCategory.set(a.category, list);
  });

  const ranked = [...byCategory.entries()]
    .filter(([cat]) => cat !== "other")
    .sort((a, b) => b[1].length - a[1].length);

  const painPoints: PainPoint[] = ranked.slice(0, 5).map(([cat, idxs]) => {
    // evidence: prefer a NEGATIVE quote, then neutral — a pain point needs a pain quote
    const negativeIdxs = idxs.filter((i) => analyses[i]?.sentiment === "negative");
    const neutralIdxs = idxs.filter((i) => analyses[i]?.sentiment === "neutral");
    const pool = negativeIdxs.length > 0 ? negativeIdxs : neutralIdxs.length > 0 ? neutralIdxs : idxs;
    const shortestIdx = pool.reduce((a, b) =>
      items[a].content.length <= items[b].content.length ? a : b,
    );
    const content = items[shortestIdx].content;
    const evidence = content.length > 90 ? `${content.slice(0, 87)}...` : content;
    return {
      topic: TOPIC_BY_CATEGORY[cat],
      frequency: idxs.length,
      evidence,
    };
  });

  const negCount = analyses.filter((a) => a.sentiment === "negative").length;
  const recommendations: Recommendation[] = ranked.slice(0, 3).map(([cat, contents], i) => {
    const freq = contents.length;
    const priority: Recommendation["priority"] = i === 0 && freq >= items.length * 0.2 ? "high" : i === 0 ? "medium" : i === 1 ? "medium" : "low";
    const actions: Record<FeedbackCategory, string> = {
      bug: "Triage and fix the reported failures; add regression tests for the affected flows",
      feature_request: "Batch the requested capabilities into the roadmap and communicate ETAs",
      ux_ui: "Run a UX review of the mentioned surfaces and ship layout improvements",
      performance: "Profile the slow paths and set a performance budget for load times",
      pricing: "Review pricing-page copy and billing flows for clarity",
      documentation: "Close the documentation gaps with guides for the mentioned flows",
      support: "Reduce first-response time and publish known-issue status",
      other: "Review miscellaneous feedback for emerging themes",
    };
    return {
      action: actions[cat],
      priority,
      justification: `${freq} of ${items.length} items (${Math.round((freq / items.length) * 100)}%) fall into this category`,
    };
  });
  if (recommendations.length === 0) {
    recommendations.push({
      action: "Collect more targeted feedback",
      priority: "medium",
      justification: "No dominant category emerged from this batch",
    });
  }

  const posCount = analyses.length - negCount - analyses.filter((a) => a.sentiment === "neutral").length;
  const top = painPoints[0];
  const summary = [
    `${analyses.length} feedback items analyzed: ${negCount} negative, ${posCount} positive, ${analyses.length - negCount - posCount} neutral.`,
    top
      ? `The dominant theme is "${top.topic.toLowerCase()}" (${top.frequency} mentions), followed by ${painPoints[1] ? `"${painPoints[1].topic.toLowerCase()}" (${painPoints[1].frequency})` : "no other recurring theme"}.`
      : "",
    recommendations[0] ? `Most urgent action: ${recommendations[0].action.toLowerCase()}.` : "",
  ]
    .filter(Boolean)
    .join(" ");

  return { summary, painPoints, recommendations };
}
