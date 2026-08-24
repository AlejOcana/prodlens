/** Run metrics: tokens, latency, cost estimation, cache and degradation tracking. */
import { modelPricing } from "./types";
import type { ProviderId, RunMetrics } from "./types";

export function emptyMetrics(): RunMetrics {
  return {
    apiCalls: 0,
    cacheHits: 0,
    inputTokens: 0,
    outputTokens: 0,
    totalTokens: 0,
    latencyMs: 0,
    degraded: 0,
    estimatedCostUsd: 0,
  };
}

/** ~4 chars per token — good enough for cost estimation without a tokenizer. */
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

export function estimateCostUsd(
  provider: ProviderId,
  model: string,
  inputTokens: number,
  outputTokens: number,
): number {
  const { priceIn, priceOut } = modelPricing(provider, model);
  return (inputTokens / 1_000_000) * priceIn + (outputTokens / 1_000_000) * priceOut;
}

export function recordCall(
  metrics: RunMetrics,
  opts: { latencyMs: number; inputTokens: number; outputTokens: number; cacheHit?: boolean; degraded?: boolean },
): void {
  if (opts.cacheHit) {
    metrics.cacheHits++;
  } else {
    metrics.apiCalls++;
    metrics.inputTokens += opts.inputTokens;
    metrics.outputTokens += opts.outputTokens;
    metrics.totalTokens += opts.inputTokens + opts.outputTokens;
    metrics.latencyMs += opts.latencyMs;
  }
  if (opts.degraded) metrics.degraded++;
}

export function finalizeCost(metrics: RunMetrics, provider: ProviderId, model: string): void {
  metrics.estimatedCostUsd = estimateCostUsd(provider, model, metrics.inputTokens, metrics.outputTokens);
}

export function formatUsd(usd: number): string {
  if (usd === 0) return "$0.00";
  if (usd < 0.01) return `$${usd.toFixed(4)}`;
  return `$${usd.toFixed(2)}`;
}
