import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  BuildError,
  buildMonth,
  malformedBuildMonth,
  parseBuildMonth,
} from '../build-month';

describe('the build month (R-09)', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('reads 2026-12 as December 2026', () => {
    expect(parseBuildMonth('2026-12')).toEqual({ year: 2026, month: 12 });
  });

  it('stops with an error that names BUILD_MONTH when the value is missing', () => {
    expect(() => parseBuildMonth(undefined)).toThrow(
      BuildError.MissingBuildMonth,
    );
    expect(BuildError.MissingBuildMonth).toContain('BUILD_MONTH');
  });

  it.each([
    ['2026-13'],
    ['2026-00'],
    ['2026-1'],
    ['26-12'],
    ['2026/12'],
    ['2026-12 '],
    [''],
  ])('stops with an error that names BUILD_MONTH for %j', (value) => {
    expect(() => parseBuildMonth(value)).toThrow(malformedBuildMonth(value));
    expect(malformedBuildMonth(value)).toContain('BUILD_MONTH');
  });

  it('is read from the environment, where the tests give 2026-12', () => {
    expect(buildMonth()).toEqual({ year: 2026, month: 12 });
    vi.stubEnv('BUILD_MONTH', '2027-08');
    expect(buildMonth()).toEqual({ year: 2027, month: 8 });
  });
});
