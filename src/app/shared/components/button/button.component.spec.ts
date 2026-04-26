import { describe, it, expect } from 'vitest';
import { ButtonComponent } from './button.component';

describe('ButtonComponent', () => {
  describe('onClick', () => {
    it('should emit clicked event when not disabled', () => {
      const component = new ButtonComponent();
      component.disabled = false;
      component.loading = false;
      
      let emitted = false;
      component.clicked.subscribe(() => {
        emitted = true;
      });
      
      component.onClick();
      expect(emitted).toBe(true);
    });

    it('should not emit when disabled', () => {
      const component = new ButtonComponent();
      component.disabled = true;
      component.loading = false;
      
      let emitted = false;
      component.clicked.subscribe(() => {
        emitted = true;
      });
      
      component.onClick();
      expect(emitted).toBe(false);
    });

    it('should not emit when loading', () => {
      const component = new ButtonComponent();
      component.disabled = false;
      component.loading = true;
      
      let emitted = false;
      component.clicked.subscribe(() => {
        emitted = true;
      });
      
      component.onClick();
      expect(emitted).toBe(false);
    });
  });

  describe('default values', () => {
    it('should have default variant primary', () => {
      const component = new ButtonComponent();
      expect(component.variant).toBe('primary');
    });

    it('should have default size md', () => {
      const component = new ButtonComponent();
      expect(component.size).toBe('md');
    });

    it('should default to not disabled', () => {
      const component = new ButtonComponent();
      expect(component.disabled).toBe(false);
    });

    it('should default to not loading', () => {
      const component = new ButtonComponent();
      expect(component.loading).toBe(false);
    });

    it('should default to not fullWidth', () => {
      const component = new ButtonComponent();
      expect(component.fullWidth).toBe(false);
    });
  });
});