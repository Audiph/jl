import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { STUDIES } from '../studies';

const README = readFileSync('README.md', 'utf8');
const CAPTURES_SECTION = /^## Captures\n([\s\S]*?)(?=^## )/m;
const CAPTURE_ROW = /^\|\s*`([a-z-]+)`\s*\|\s*([^|]*?)\s*\|/gm;
const CODE_SPAN = /^`([^`]+)`$/;

interface CaptureSource {
  readonly slug: string;
  readonly source: string;
}

const captureSourcesOf = (readme: string): ReadonlyArray<CaptureSource> =>
  Array.from(
    (CAPTURES_SECTION.exec(readme)?.[1] ?? '').matchAll(CAPTURE_ROW),
    ([, slug = '', source = '']) => ({
      slug,
      source: CODE_SPAN.exec(source)?.[1] ?? source,
    }),
  );

const linksNotCaptured = (readme: string): ReadonlyArray<string> => {
  const sources = captureSourcesOf(readme);
  return STUDIES.filter(
    (study) =>
      study.url !== undefined &&
      !sources.some(
        (capture) =>
          capture.slug === study.slug && capture.source === study.url,
      ),
  ).map((study) => study.slug);
};

describe('the link of a client study is the page that its capture shows (I-04)', () => {
  it('reads the rows of the README table Captures', () => {
    expect(captureSourcesOf(README).map((capture) => capture.slug)).toEqual([
      'continue',
      'marys-land-farm',
      'ravel',
      'continue-small',
      'marys-land-farm-small',
      'ravel-small',
      'portrait',
      'portrait-small',
    ]);
  });

  it('each study with a link has a capture whose Source is that link', () => {
    expect(linksNotCaptured(README)).toEqual([]);
  });

  it('a copy of the table with a different Source fails the check', () => {
    const changed = README.replace(
      '`https://resurgence.thrudark.com/`',
      '`https://www.thrudark.com/`',
    );
    expect(changed, 'the change did not apply').not.toBe(README);
    expect(linksNotCaptured(changed)).toEqual(['continue']);
  });

  it('a copy of the table with no row for a study with a link fails the check', () => {
    const changed = README.replace(/^\| `marys-land-farm`.*\n/m, '');
    expect(changed, 'the change did not apply').not.toBe(README);
    expect(linksNotCaptured(changed)).toEqual(['marys-land-farm']);
  });
});
