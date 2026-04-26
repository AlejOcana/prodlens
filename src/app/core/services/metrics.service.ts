// Metrics Service - Track cost and performance
import { Injectable, signal } from '@angular/core';

export interface MetricSnapshot {
  timestamp: number;
  latencyMs: number;
  tokens: number;
  costCents: number;
  cacheHit: boolean;
  success: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class MetricsService {
  private _metrics = signal<MetricSnapshot[]>([]);
  
  readonly metrics = this._metrics.asReadonly();

  private _cacheHits = signal(0);
  private _cacheMisses = signal(0);
  
  readonly cacheHits = this._cacheHits.asReadonly();
  readonly cacheMisses = this._cacheMisses.asReadonly();

  recordMetric(
    latencyMs: number,
    tokens: number,
    cacheHit: boolean,
    success: boolean
  ): void {
    const costCents = this.estimateCost(tokens);
    
    this._metrics.update((metrics) => [
      ...metrics,
      {
        timestamp: Date.now(),
        latencyMs,
        tokens,
        costCents,
        cacheHit,
        success,
      },
    ]);

    if (cacheHit) {
      this._cacheHits.update((v) => v + 1);
    } else {
      this._cacheMisses.update((v) => v + 1);
    }
  }

  recordError(): void {
    this._metrics.update((metrics) => [
      ...metrics,
      {
        timestamp: Date.now(),
        latencyMs: 0,
        tokens: 0,
        costCents: 0,
        cacheHit: false,
        success: false,
      },
    ]);
  }

  estimateCost(tokens: number, model: string = 'gpt-4o-mini'): number {
    // pricing: $0.15/M input, $0.60/M output for gpt-4o-mini
    const inputCostPerM = model === 'gpt-4o-mini' ? 0.15 : 0.50;
    const outputCostPerM = model === 'gpt-4o-mini' ? 0.60 : 1.50;
    
    // Assume 70% input, 30% output
    const inputTokens = Math.floor(tokens * 0.7);
    const outputTokens = Math.floor(tokens * 0.3);
    
    const cost = (inputTokens / 1_000_000) * inputCostPerM +
                (outputTokens / 1_000_000) * outputCostPerM;
    
    return Math.round(cost * 100) / 100; // Return in cents
  }

  getAverageLatency(): number {
    const metrics = this._metrics();
    const successfulMetrics = metrics.filter((m) => m.success && m.latencyMs > 0);
    
    if (successfulMetrics.length === 0) return 0;
    
    const total = successfulMetrics.reduce((sum, m) => sum + m.latencyMs, 0);
    return Math.round(total / successfulMetrics.length);
  }

  getAverageTokens(): number {
    const metrics = this._metrics();
    const successfulMetrics = metrics.filter((m) => m.success && m.tokens > 0);
    
    if (successfulMetrics.length === 0) return 0;
    
    const total = successfulMetrics.reduce((sum, m) => sum + m.tokens, 0);
    return Math.round(total / successfulMetrics.length);
  }

  getTotalCost(): number {
    const metrics = this._metrics();
    return metrics.reduce((sum, m) => sum + m.costCents, 0);
  }

  getCacheHitRate(): number {
    const hits = this._cacheHits();
    const misses = this._cacheMisses();
    const total = hits + misses;
    
    if (total === 0) return 0;
    return Math.round((hits / total) * 100);
  }

  getSuccessRate(): number {
    const metrics = this._metrics();
    if (metrics.length === 0) return 0;
    
    const successful = metrics.filter((m) => m.success).length;
    return Math.round((successful / metrics.length) * 100);
  }

  reset(): void {
    this._metrics.set([]);
    this._cacheHits.set(0);
    this._cacheMisses.set(0);
  }
}