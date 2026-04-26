import { describe, it, expect, beforeEach } from 'vitest';
import { CacheService } from './cache.service';

describe('CacheService', () => {
  let service: CacheService;

  beforeEach(() => {
    service = new CacheService();
  });

  describe('set and get', () => {
    it('should store and retrieve value', () => {
      service.set('key1', 'value1');
      const result = service.get<string>('key1');
      expect(result).toBe('value1');
    });

    it('should return null for non-existent key', () => {
      const result = service.get('nonexistent');
      expect(result).toBeNull();
    });
  });

  describe('has', () => {
    it('should return true for existing key', () => {
      service.set('key1', 'value1');
      expect(service.has('key1')).toBe(true);
    });

    it('should return false for non-existent key', () => {
      expect(service.has('nonexistent')).toBe(false);
    });
  });

  describe('delete', () => {
    it('should delete a key', () => {
      service.set('key1', 'value1');
      service.delete('key1');
      expect(service.has('key1')).toBe(false);
    });
  });

  describe('clear', () => {
    it('should clear all entries', () => {
      service.set('key1', 'value1');
      service.set('key2', 'value2');
      service.clear();
      expect(service.has('key1')).toBe(false);
      expect(service.has('key2')).toBe(false);
    });
  });

  describe('generateKey', () => {
    it('should generate consistent keys', () => {
      const key1 = service.generateKey('input1', 1);
      const key2 = service.generateKey('input1', 1);
      expect(key1).toBe(key2);
    });

    it('should generate different keys for different inputs', () => {
      const key1 = service.generateKey('input1', 1);
      const key2 = service.generateKey('input2', 1);
      expect(key1).not.toBe(key2);
    });

    it('should generate different keys for different versions', () => {
      const key1 = service.generateKey('input1', 1);
      const key2 = service.generateKey('input1', 2);
      expect(key1).not.toBe(key2);
    });

    it('should return string starting with cache_', () => {
      const key = service.generateKey('test', 1);
      expect(key.startsWith('cache_')).toBe(true);
    });
  });

  describe('getStats', () => {
    it('should return correct size', () => {
      service.set('key1', 'value1');
      service.set('key2', 'value2');
      const stats = service.getStats();
      expect(stats.size).toBe(2);
    });

    it('should return all keys', () => {
      service.set('key1', 'value1');
      service.set('key2', 'value2');
      const stats = service.getStats();
      expect(stats.keys).toContain('key1');
      expect(stats.keys).toContain('key2');
    });
  });

  describe('TTL', () => {
    it('should expire entries after TTL', async () => {
      service.set('key1', 'value1', 10); // 10ms TTL
      await new Promise(resolve => setTimeout(resolve, 20));
      expect(service.has('key1')).toBe(false);
    });

    it('should still return value before TTL expires', async () => {
      service.set('key1', 'value1', 100); // 100ms TTL
      await new Promise(resolve => setTimeout(resolve, 50));
      expect(service.has('key1')).toBe(true);
    });
  });
});