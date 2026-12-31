import { describe, expect, it } from 'vitest';
import { formatPounds } from '../format';

const WHOLE_POUNDS = 120;
const POUNDS_AND_PENCE = 1_249.5;

describe('formatPounds (index-lab, what the feature needs)', () => {
  it('writes a price in pounds with its two decimals', () => {
    expect(formatPounds(WHOLE_POUNDS)).toBe('£120.00');
    expect(formatPounds(POUNDS_AND_PENCE)).toBe('£1,249.50');
  });
});
