import { describe, expect, it } from 'vitest';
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
  it('are 3,410 tests, 99.14% of lines and 18 implemented specs, counted on 3 December 2026', () => {
    expect(RAVEL_MEASURES).toEqual({
      tests: 3410,
      lineCoveragePercent: 99.14,
      implementedSpecs: 18,
      countedOn: { year: 2026, month: 12, day: 3 },
    });
  });
});
