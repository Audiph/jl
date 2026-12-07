import { basename } from 'node:path';
import react from '@vitejs/plugin-react';
import sharp from 'sharp';
import { defineConfig, type Plugin } from 'vitest/config';
import { SOURCE_FOLDER, TEST_FOLDER } from './scripts/check-coverage.ts';
import { COVERAGE_EXEMPTIONS } from './scripts/coverage-exemptions.ts';

const TEST_TIMEOUT_MS = 20_000;
const COVERAGE_THRESHOLD_PERCENT = 90;
const TEST_BUILD_MONTH = '2026-12';
const PAGE_TEST = '.dom.test.ts';
const STATIC_IMAGE = /\.webp(\?.*)?$/;
const QUERY = /\?.*$/;
const STATIC_MEDIA_PATH = '/_next/static/media/';

const staticImageData: Plugin = {
  name: 'static-image-data',
  enforce: 'pre',
  load: async (id) => {
    if (!STATIC_IMAGE.test(id)) return null;
    const file = id.replace(QUERY, '');
    const { width, height } = await sharp(file).metadata();
    const src = `${STATIC_MEDIA_PATH}${basename(file)}`;
    return `export default ${JSON.stringify({ src, width, height })};`;
  },
};

export default defineConfig({
  plugins: [react(), staticImageData],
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
          exclude: [`scripts/${TEST_FOLDER}/**/*${PAGE_TEST}`],
        },
      },
      {
        extends: true,
        test: {
          name: 'scripts in a page',
          environment: 'jsdom',
          include: [`scripts/${TEST_FOLDER}/**/*${PAGE_TEST}`],
        },
      },
    ],
  },
});
