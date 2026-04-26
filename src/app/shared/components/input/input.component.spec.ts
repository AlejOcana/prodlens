import { describe, it, expect, beforeEach } from 'vitest';
import { InputComponent } from './input.component';

describe('InputComponent', () => {
  let component: InputComponent;

  beforeEach(() => {
    component = new InputComponent();
  });

  describe('default values', () => {
    it('should have default label', () => {
      expect(component.label).toBe('');
    });

    it('should have default placeholder', () => {
      expect(component.placeholder).toBe('');
    });

    it('should not be disabled by default', () => {
      expect(component.disabled).toBe(false);
    });

    it('should have default type text', () => {
      expect(component.type).toBe('text');
    });
  });

  describe('input properties', () => {
    it('should accept custom label', () => {
      component.label = 'Email';
      expect(component.label).toBe('Email');
    });

    it('should accept custom placeholder', () => {
      component.placeholder = 'Enter email';
      expect(component.placeholder).toBe('Enter email');
    });

    it('should accept disabled state', () => {
      component.disabled = true;
      expect(component.disabled).toBe(true);
    });

    it('should accept custom type', () => {
      component.type = 'email';
      expect(component.type).toBe('email');
    });
  });
});