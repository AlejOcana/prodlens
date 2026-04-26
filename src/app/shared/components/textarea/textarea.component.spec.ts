import { describe, it, expect, beforeEach } from 'vitest';
import { TextareaComponent } from './textarea.component';

describe('TextareaComponent', () => {
  let component: TextareaComponent;

  beforeEach(() => {
    component = new TextareaComponent();
  });

  describe('default values', () => {
    it('should have empty placeholder', () => {
      expect(component.placeholder).toBe('');
    });

    it('should have empty label', () => {
      expect(component.label).toBe('');
    });

    it('should have empty error', () => {
      expect(component.error).toBe('');
    });

    it('should not be disabled by default', () => {
      expect(component.disabled).toBe(false);
    });

    it('should have default 5 rows', () => {
      expect(component.rows).toBe(5);
    });

    it('should have null maxLength by default', () => {
      expect(component.maxLength).toBeNull();
    });
  });

  describe('ControlValueAccessor', () => {
    it('should write value', () => {
      component.writeValue('test value');
      expect(component.value).toBe('test value');
    });

    it('should write empty string for null value', () => {
      component.writeValue(null);
      expect(component.value).toBe('');
    });

    it('should register onChange', () => {
      let called = false;
      component.registerOnChange(() => {
        called = true;
      });
      component.onInputChange({ target: { value: 'new value' } } as any);
      expect(called).toBe(true);
    });

    it('should register onTouched', () => {
      let called = false;
      component.registerOnTouched(() => {
        called = true;
      });
      component.onBlur();
      expect(called).toBe(true);
    });

    it('should set disabled state', () => {
      component.setDisabledState(true);
      expect(component.disabled).toBe(true);
    });
  });

  describe('onInputChange', () => {
    it('should update value and call onChange', () => {
      let newValue = '';
      component.registerOnChange((value) => {
        newValue = value;
      });
      component.onInputChange({ target: { value: 'updated' } } as any);
      expect(component.value).toBe('updated');
      expect(newValue).toBe('updated');
    });
  });
});