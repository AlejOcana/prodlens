import { defineConfig } from 'vitest/config';
import '@angular/compiler';

export default defineConfig({
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['src/**/*.spec.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
    },
    setupFiles: ['src/test/setup.ts'],
  },
});