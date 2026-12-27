export interface CalendarDay {
  readonly year: number;
  readonly month: number;
  readonly day: number;
}

export interface RavelMeasures {
  readonly tests: number;
  readonly lineCoveragePercent: number;
  readonly implementedSpecs: number;
  readonly countedOn: CalendarDay;
}

export const CONTINUE_BRAND_COUNT = 40;

export const CONTINUE_BRAND_SUFFIX = '+';

export const CONTINUE_BRAND_LABEL = `${CONTINUE_BRAND_COUNT}${CONTINUE_BRAND_SUFFIX}`;

export const RAVEL_MEASURES: RavelMeasures = {
  tests: 3_411,
  lineCoveragePercent: 99.14,
  implementedSpecs: 18,
  countedOn: { year: 2026, month: 12, day: 28 },
};
