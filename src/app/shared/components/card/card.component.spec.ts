import { describe, it, expect, beforeEach } from 'vitest';
import { CardComponent } from './card.component';

describe('CardComponent', () => {
  let component: CardComponent;

  beforeEach(() => {
    component = new CardComponent();
  });

  describe('default values', () => {
    it('should have padding md by default', () => {
      expect(component.padding).toBe('md');
    });

    it('should not be hoverable by default', () => {
      expect(component.hoverable).toBe(false);
    });

    it('should not have title by default', () => {
      expect(component.title).toBeUndefined();
    });

    it('should not have subtitle by default', () => {
      expect(component.subtitle).toBeUndefined();
    });
  });

  describe('getCardClasses', () => {
    it('should return card class', () => {
      const classes = component.getCardClasses();
      expect(classes).toContain('card');
      expect(classes).toContain('card-padding-md');
    });

    it('should include hoverable class when hoverable', () => {
      component.hoverable = true;
      const classes = component.getCardClasses();
      expect(classes).toContain('card-hoverable');
    });

    it('should include padding-none when padding is none', () => {
      component.padding = 'none';
      const classes = component.getCardClasses();
      expect(classes).toContain('card-padding-none');
    });
  });
});