import { describe, expect, it } from 'vitest';
import { valueText, WORK_ENTRY_VALUES } from '../../copy';
import { formatCount } from '../../format';
import { RAVEL_MEASURES } from '../measures';
import { StudySlug } from '../studies';

describe('the values of the work entries, with the numbers of the content (work R-04)', () => {
  it('are "40+ brands", "Apr to Jun 2026" and "3,410 tests", in the sequence of the studies', () => {
    expect(
      Object.values(StudySlug).map((slug) =>
        valueText(WORK_ENTRY_VALUES[slug]),
      ),
    ).toEqual(['40+ brands', 'Apr to Jun 2026', '3,410 tests']);
  });

  it('formatCount gives 3,410 for the test count of ravel', () => {
    expect(formatCount(RAVEL_MEASURES.tests)).toBe('3,410');
    expect(formatCount(3410)).toBe('3,410');
  });
});
