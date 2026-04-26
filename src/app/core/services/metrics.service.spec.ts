import { describe, it, expect, beforeEach } from 'vitest';
import { MetricsService, MetricSnapshot } from './metrics.service';

describe('MetricsService', () => {
  let service: MetricsService;

  beforeEach(() => {
    service = new MetricsService();
  });

  describe('recordMetric', () => {
    it('should record a metric', () => {
      service.recordMetric(1000, 500, false, true);
      expect(service.metrics().length).toBe(1);
    });

    it('should increment cache hits when cacheHit is true', () => {
      service.recordMetric(1000, 500, true, true);
      expect(service.getCacheHitRate()).toBe(100);
    });

    it('should increment cache misses when cacheHit is false', () => {
      service.recordMetric(1000, 500, false, true);
      expect(service.getCacheHitRate()).toBe(0);
    });
  });

  describe('estimateCost', () => {
    it('should estimate cost for gpt-4o-mini', () => {
      const cost = service.estimateCost(100000, 'gpt-4o-mini');
      expect(cost).toBeGreaterThan(0);
    });

    it('should estimate cost for gpt-4o', () => {
      const cost = service.estimateCost(100000, 'gpt-4o');
      expect(cost).toBeGreaterThan(0);
    });

    it('should return 0 for 0 tokens', () => {
      const cost = service.estimateCost(0);
      expect(cost).toBe(0);
    });
  });

  describe('getAverageLatency', () => {
    it('should return 0 when no metrics', () => {
      expect(service.getAverageLatency()).toBe(0);
    });

    it('should calculate average latency', () => {
      service.recordMetric(1000, 500, false, true);
      service.recordMetric(2000, 500, false, true);
      expect(service.getAverageLatency()).toBe(1500);
    });

    it('should only consider successful metrics', () => {
      service.recordMetric(1000, 500, false, true);
      service.recordMetric(2000, 500, false, false);
      expect(service.getAverageLatency()).toBe(1000);
    });
  });

  describe('getTotalCost', () => {
    it('should return 0 when no metrics', () => {
      expect(service.getTotalCost()).toBe(0);
    });

    it('should sum all costs', () => {
      service.recordMetric(1000, 100000, false, true);
      service.recordMetric(1000, 100000, false, true);
      expect(service.getTotalCost()).toBeGreaterThan(0);
    });
  });

  describe('getCacheHitRate', () => {
    it('should return 0 when no metrics', () => {
      expect(service.getCacheHitRate()).toBe(0);
    });

    it('should calculate hit rate', () => {
      service.recordMetric(1000, 500, true, true);
      service.recordMetric(1000, 500, false, true);
      expect(service.getCacheHitRate()).toBe(50);
    });
  });

  describe('getSuccessRate', () => {
    it('should return 0 when no metrics', () => {
      expect(service.getSuccessRate()).toBe(0);
    });

    it('should calculate success rate', () => {
      service.recordMetric(1000, 500, false, true);
      service.recordMetric(1000, 500, false, false);
      expect(service.getSuccessRate()).toBe(50);
    });
  });

  describe('reset', () => {
    it('should clear all metrics', () => {
      service.recordMetric(1000, 500, false, true);
      service.reset();
      expect(service.metrics().length).toBe(0);
      expect(service.getCacheHitRate()).toBe(0);
    });
  });
});