import { describe, expect, it } from 'vitest';
import { testingLine } from '../../copy';
import { formatPercentRoundedDown } from '../../format';
import {
  CONTINUE_BRAND_COUNT,
  CONTINUE_BRAND_LABEL,
  CONTINUE_BRAND_SUFFIX,
  RAVEL_MEASURES,
} from '../measures';

describe('the brand count of Continue (R-07)', () => {
  it('is at least 40, labelled 40+', () => {
    expect(CONTINUE_BRAND_COUNT).toBe(40);
    expect(CONTINUE_BRAND_LABEL).toBe('40+');
  });

  it('makes the label from the count and its suffix, the + that the work entry also writes (work R-04)', () => {
    expect(CONTINUE_BRAND_SUFFIX).toBe('+');
    expect(CONTINUE_BRAND_LABEL).toBe(
      `${CONTINUE_BRAND_COUNT}${CONTINUE_BRAND_SUFFIX}`,
    );
  });
});

describe("ravel's numbers (R-07)", () => {
  it('are 3,411 tests, 99.14% of lines and 18 implemented specs, counted on 28 December 2026', () => {
    expect(RAVEL_MEASURES).toEqual({
      tests: 3411,
      lineCoveragePercent: 99.14,
      implementedSpecs: 18,
      countedOn: { year: 2026, month: 12, day: 28 },
    });
  });
});

describe("line 2 of How I work, from ravel's numbers (home-sections R-02)", () => {
  it('reads 3,411 tests and 99% line coverage', () => {
    expect(testingLine(RAVEL_MEASURES)).toBe(
      'I test what I ship. ravel has 3,411 tests and 99% line coverage.',
    );
  });

  it('rounds 99.14 down to 99%', () => {
    expect(formatPercentRoundedDown(99.14)).toBe('99%');
  });

  it('follows the measures it is given', () => {
    expect(
      testingLine({
        ...RAVEL_MEASURES,
        tests: 12_000,
        lineCoveragePercent: 97.9,
      }),
    ).toBe('I test what I ship. ravel has 12,000 tests and 97% line coverage.');
  });
});
