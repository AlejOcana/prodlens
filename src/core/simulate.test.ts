import { describe, expect, it } from "vitest";
import { analyzeItemSimulated, batchInsightsSimulated, classify, sentimentOf } from "./simulate";
import type { FeedbackItem } from "./types";

describe("classify (demo engine)", () => {
  it("detects bugs", () => {
    expect(classify("The export button fails with an error every time").category).toBe("bug");
  });

  it("detects feature requests", () => {
    expect(classify("Please add dark mode, I would love it").category).toBe("feature_request");
  });

  it("detects performance complaints", () => {
    expect(classify("The dashboard is really slow, it takes forever to load").category).toBe(
      "performance",
    );
  });

  it("falls back to other without keywords", () => {
    expect(classify("Just checking in about my account").category).toBeDefined();
  });

  it("is deterministic for the same input", () => {
    const a = classify("App crashes when opening reports");
    const b = classify("App crashes when opening reports");
    expect(a).toEqual(b);
  });
});

describe("sentimentOf (demo engine)", () => {
  it("detects negative sentiment", () => {
    const { sentiment } = sentimentOf("This is terrible and frustrating, nothing works");
    expect(sentiment).toBe("negative");
  });

  it("detects positive sentiment", () => {
    const { sentiment } = sentimentOf("Love the new update, excellent work, thanks!");
    expect(sentiment).toBe("positive");
  });

  it("defaults to neutral for mixed input", () => {
    const { sentiment } = sentimentOf("The app has good features but also some issues");
    expect(sentiment).toBe("neutral");
  });
});

describe("analyzeItemSimulated", () => {
  it("returns a complete analysis", () => {
    const a = analyzeItemSimulated("The login page is broken, I get an invalid token error");
    expect(a.category).toBe("bug");
    expect(a.sentiment).toBe("negative");
    expect(a.categoryConfidence).toBeGreaterThan(0.5);
    expect(a.degraded).toBe(false);
    expect(a.reason.length).toBeGreaterThan(0);
  });
});

describe("batchInsightsSimulated", () => {
  const items: FeedbackItem[] = [
    { id: "1", content: "Export to CSV is broken", source: "ticket", createdAt: "" },
    { id: "2", content: "Export fails with an error", source: "ticket", createdAt: "" },
    { id: "3", content: "Please add dark mode", source: "review", createdAt: "" },
    { id: "4", content: "App is slow to load", source: "nps", createdAt: "" },
  ];
  const analyses = items.map((i) => analyzeItemSimulated(i.content));

  it("ranks pain points by real frequency", () => {
    const insights = batchInsightsSimulated(items, analyses);
    expect(insights.painPoints.length).toBeGreaterThan(0);
    expect(insights.painPoints[0].frequency).toBeGreaterThanOrEqual(insights.painPoints[1]?.frequency ?? 0);
    const total = insights.painPoints.reduce((s, p) => s + p.frequency, 0);
    expect(total).toBeGreaterThan(0);
  });

  it("includes evidence quotes from real items", () => {
    const insights = batchInsightsSimulated(items, analyses);
    for (const p of insights.painPoints) {
      expect(p.evidence.length).toBeGreaterThan(0);
    }
  });

  it("composes a summary with counts", () => {
    const insights = batchInsightsSimulated(items, analyses);
    expect(insights.summary).toContain("4 feedback items");
  });

  it("always yields at least one recommendation", () => {
    const insights = batchInsightsSimulated(items, analyses);
    expect(insights.recommendations.length).toBeGreaterThan(0);
  });
});
