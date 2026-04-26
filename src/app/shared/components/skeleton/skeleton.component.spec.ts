import { describe, it, expect, beforeEach } from 'vitest';
import { SkeletonComponent } from './skeleton.component';

describe('SkeletonComponent', () => {
  let component: SkeletonComponent;

  beforeEach(() => {
    component = new SkeletonComponent();
  });

  describe('default values', () => {
    it('should have default width 100%', () => {
      expect(component.width).toBe('100%');
    });

    it('should have default height 1rem', () => {
      expect(component.height).toBe('1rem');
    });

    it('should have default variant text', () => {
      expect(component.variant).toBe('text');
    });

    it('should not be rounded by default', () => {
      expect(component.rounded).toBe(false);
    });
  });

  describe('variant variants', () => {
    it('should accept circular variant', () => {
      component.variant = 'circular';
      expect(component.variant).toBe('circular');
    });

    it('should accept rectangular variant', () => {
      component.variant = 'rectangular';
      expect(component.variant).toBe('rectangular');
    });

    it('should accept text variant', () => {
      component.variant = 'text';
      expect(component.variant).toBe('text');
    });
  });

  describe('custom properties', () => {
    it('should accept custom width', () => {
      component.width = '200px';
      expect(component.width).toBe('200px');
    });

    it('should accept custom height', () => {
      component.height = '2rem';
      expect(component.height).toBe('2rem');
    });

    it('should accept rounded', () => {
      component.rounded = true;
      expect(component.rounded).toBe(true);
    });
  });
});