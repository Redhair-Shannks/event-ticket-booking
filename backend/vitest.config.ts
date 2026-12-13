import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      // Process entry points are thin wiring, exercised manually rather than in tests.
      exclude: ['src/server.ts', 'src/scripts/**'],
      reporter: ['text', 'html', 'json-summary'],
    },
  },
});
