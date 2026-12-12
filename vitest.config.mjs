import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['test/**/*.test.js'],
    environment: 'node',
    // Avoid oversubscribing CPU-heavy password tests on high-core-count hosts.
    minWorkers: 1,
    maxWorkers: 4,
    coverage: {
      provider: 'v8',
      reportsDirectory: './output/coverage',
      reporter: ['text', 'html', 'json-summary'],
      include: [
        'functions/api/**/*.js',
        'src/shared/**/*.js',
      ],
      thresholds: {
        lines: 80,
        statements: 80,
        functions: 80,
        branches: 60,
      },
    },
  },
});
