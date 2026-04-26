import { describe, it, expect, beforeEach } from 'vitest';
import { FeedbackService } from './feedback.service';

describe('FeedbackService', () => {
  let service: FeedbackService;

  beforeEach(() => {
    service = new FeedbackService();
  });

  describe('getFeedback', () => {
    it('should return an array of feedback items', () => {
      const feedback = service.getFeedback();
      expect(Array.isArray(feedback)).toBe(true);
      expect(feedback.length).toBeGreaterThan(0);
    });

    it('should return feedback with required properties', () => {
      const feedback = service.getFeedback();
      const first = feedback[0];
      expect(first).toHaveProperty('id');
      expect(first).toHaveProperty('content');
      expect(first).toHaveProperty('source');
      expect(first).toHaveProperty('sentiment');
      expect(first).toHaveProperty('category');
      expect(first).toHaveProperty('createdAt');
    });
  });

  describe('getSourceStats', () => {
    it('should return stats for each source', () => {
      const stats = service.getSourceStats();
      expect(stats).toHaveProperty('review');
      expect(stats).toHaveProperty('ticket');
      expect(stats).toHaveProperty('nps');
      expect(stats).toHaveProperty('support');
      expect(stats).toHaveProperty('other');
    });

    it('should return non-negative numbers', () => {
      const stats = service.getSourceStats();
      expect(stats.review).toBeGreaterThanOrEqual(0);
      expect(stats.ticket).toBeGreaterThanOrEqual(0);
      expect(stats.nps).toBeGreaterThanOrEqual(0);
      expect(stats.support).toBeGreaterThanOrEqual(0);
      expect(stats.other).toBeGreaterThanOrEqual(0);
    });

    it('should sum to total count', () => {
      const stats = service.getSourceStats();
      const total = service.getTotalCount();
      const sum = stats.review + stats.ticket + stats.nps + stats.support + stats.other;
      expect(sum).toBe(total);
    });
  });

  describe('getTotalCount', () => {
    it('should return correct total', () => {
      const feedback = service.getFeedback();
      expect(service.getTotalCount()).toBe(feedback.length);
    });
  });

  describe('getFeedbackById', () => {
    it('should return feedback by id', () => {
      const feedback = service.getFeedback();
      const first = feedback[0];
      const result = service.getFeedbackById(first.id);
      expect(result).toBeDefined();
      expect(result?.id).toBe(first.id);
    });

    it('should return undefined for non-existent id', () => {
      const result = service.getFeedbackById('non-existent-id');
      expect(result).toBeUndefined();
    });
  });

  describe('getFeedbackBySource', () => {
    it('should filter by source', () => {
      const reviewFeedback = service.getFeedbackBySource('review');
      expect(reviewFeedback.length).toBeGreaterThan(0);
      reviewFeedback.forEach(f => {
        expect(f.source).toBe('review');
      });
    });
  });
});