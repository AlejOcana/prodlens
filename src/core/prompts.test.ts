import { describe, expect, it } from "vitest";
import { extractJson, PROMPTS, validateOutput } from "./prompts";

const validItem = {
  category: "bug",
  confidence: 0.9,
  sentiment: "negative",
  score: 0.2,
  reason: "Reports a crash",
};

describe("extractJson", () => {
  it("parses plain JSON", () => {
    expect(extractJson('{"a":1}')).toEqual({ a: 1 });
  });

  it("parses JSON wrapped in markdown fences", () => {
    expect(extractJson('```json\n{"a":1}\n```')).toEqual({ a: 1 });
  });

  it("parses JSON embedded in prose", () => {
    expect(extractJson('Here is the result: {"a":1} hope it helps')).toEqual({ a: 1 });
  });

  it("returns null for non-JSON", () => {
    expect(extractJson("no json here")).toBeNull();
  });
});

describe("validateOutput", () => {
  it("accepts a valid itemAnalysis output", () => {
    const out = validateOutput("itemAnalysis", JSON.stringify(validItem));
    expect(out).not.toBeNull();
    expect(out!.category).toBe("bug");
  });

  it("rejects an unknown category", () => {
    const bad = { ...validItem, category: "not_a_category" };
    expect(validateOutput("itemAnalysis", JSON.stringify(bad))).toBeNull();
  });

  it("rejects out-of-range confidence", () => {
    const bad = { ...validItem, confidence: 1.5 };
    expect(validateOutput("itemAnalysis", JSON.stringify(bad))).toBeNull();
  });

  it("accepts fenced output for pain_points", () => {
    const raw = '```json\n{"pain_points":[{"topic":"Login","frequency":3,"evidence":"invalid token"}]}\n```';
    const out = validateOutput("pain_points", raw);
    expect(out).not.toBeNull();
    expect(out!.pain_points[0].topic).toBe("Login");
  });

  it("rejects recommendations with invalid priority", () => {
    const raw = JSON.stringify({
      recommendations: [{ action: "Fix", priority: "urgent", justification: "because" }],
    });
    expect(validateOutput("recommendations", raw)).toBeNull();
  });
});

describe("prompt registry", () => {
  it("serves v2 prompts with changelog", () => {
    for (const spec of Object.values(PROMPTS)) {
      expect(spec.version).toBe(2);
      expect(spec.changelog.length).toBeGreaterThan(0);
      expect(spec.prompt.length).toBeGreaterThan(50);
    }
  });
});
