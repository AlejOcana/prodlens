import { describe, expect, it } from "vitest";
import { emptyMetrics, estimateCostUsd, estimateTokens, finalizeCost, formatUsd, recordCall } from "./metrics";

describe("metrics", () => {
  it("estimates tokens at ~4 chars/token", () => {
    expect(estimateTokens("abcd")).toBe(1);
    expect(estimateTokens("a".repeat(9))).toBe(3);
  });

  it("prices gpt-4o-mini at $0.15/1M in and $0.60/1M out", () => {
    const cost = estimateCostUsd("openai", "gpt-4o-mini", 1_000_000, 1_000_000);
    expect(cost).toBeCloseTo(0.75, 5);
  });

  it("prices gpt-4o at $2.50/1M in and $10/1M out", () => {
    const cost = estimateCostUsd("openai", "gpt-4o", 1_000_000, 1_000_000);
    expect(cost).toBeCloseTo(12.5, 5);
  });

  it("prices OpenCode Zen free models at zero", () => {
    const cost = estimateCostUsd("opencode-zen", "big-pickle", 1_000_000, 1_000_000);
    expect(cost).toBe(0);
    const cost2 = estimateCostUsd("opencode-zen", "nemotron-3-ultra-free", 500_000, 500_000);
    expect(cost2).toBe(0);
  });

  it("counts api calls but not cache hits", () => {
    const m = emptyMetrics();
    recordCall(m, { latencyMs: 100, inputTokens: 10, outputTokens: 20 });
    recordCall(m, { latencyMs: 0, inputTokens: 0, outputTokens: 0, cacheHit: true });
    expect(m.apiCalls).toBe(1);
    expect(m.cacheHits).toBe(1);
    expect(m.totalTokens).toBe(30);
    expect(m.latencyMs).toBe(100);
  });

  it("tracks degraded answers", () => {
    const m = emptyMetrics();
    recordCall(m, { latencyMs: 5, inputTokens: 0, outputTokens: 0, degraded: true });
    expect(m.degraded).toBe(1);
  });

  it("finalizes cost from accumulated tokens", () => {
    const m = emptyMetrics();
    m.inputTokens = 100_000;
    m.outputTokens = 50_000;
    finalizeCost(m, "openai", "gpt-4o-mini");
    // 0.1M * 0.15 + 0.05M * 0.60 = 0.015 + 0.03
    expect(m.estimatedCostUsd).toBeCloseTo(0.045, 6);
  });

  it("formats usd for display", () => {
    expect(formatUsd(0)).toBe("$0.00");
    expect(formatUsd(0.0042)).toBe("$0.0042");
    expect(formatUsd(1.5)).toBe("$1.50");
  });
});
