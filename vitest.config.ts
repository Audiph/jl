import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { SOURCE_FOLDER, TEST_FOLDER } from './scripts/check-coverage.ts';
import { COVERAGE_EXEMPTIONS } from './scripts/coverage-exemptions.ts';

const TEST_TIMEOUT_MS = 20_000;
const COVERAGE_THRESHOLD_PERCENT = 90;
const TEST_BUILD_MONTH = '2026-12';

export default defineConfig({
  plugins: [react()],
  test: {
    testTimeout: TEST_TIMEOUT_MS,
    restoreMocks: true,
    env: { BUILD_MONTH: TEST_BUILD_MONTH },
    coverage: {
      provider: 'v8',
      include: [`${SOURCE_FOLDER}/**`],
      exclude: [
        `**/${TEST_FOLDER}/**`,
        ...COVERAGE_EXEMPTIONS.map((exemption) => exemption.file),
      ],
      reporter: [['text', { skipFull: false }], 'json-summary'],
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
          include: [`${SOURCE_FOLDER}/**/${TEST_FOLDER}/**/*.test.{ts,tsx}`],
          setupFiles: [`${SOURCE_FOLDER}/${TEST_FOLDER}/setup.ts`],
        },
      },
      {
        extends: true,
        test: {
          name: 'scripts',
          environment: 'node',
          include: [`scripts/${TEST_FOLDER}/**/*.test.ts`],
        },
      },
    ],
  },
});
