import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { COVERAGE_EXEMPTIONS } from './scripts/coverage-exemptions.ts';

const TEST_TIMEOUT_MS = 20_000;
const COVERAGE_THRESHOLD_PERCENT = 90;

export default defineConfig({
  plugins: [react()],
  test: {
    testTimeout: TEST_TIMEOUT_MS,
    restoreMocks: true,
    coverage: {
      provider: 'v8',
      include: ['src/**'],
      exclude: [
        '**/__test__/**',
        ...COVERAGE_EXEMPTIONS.map((exemption) => exemption.file),
      ],
      reporter: ['text', 'json-summary'],
      thresholds: {
        lines: COVERAGE_THRESHOLD_PERCENT,
        functions: COVERAGE_THRESHOLD_PERCENT,
      },
    },
    projects: [
      {
        extends: true,
        test: {
          name: 'app',
          environment: 'jsdom',
          include: ['src/**/__test__/**/*.test.{ts,tsx}'],
          setupFiles: ['src/__test__/setup.ts'],
        },
      },
      {
        extends: true,
        test: {
          name: 'scripts',
          environment: 'node',
          include: ['scripts/__test__/**/*.test.ts'],
        },
      },
    ],
  },
});
