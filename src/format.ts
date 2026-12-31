import { PERCENT_SCALE } from './numbers.ts';

export const BRITISH_ENGLISH = 'en-GB';

const WHOLE_NUMBER = new Intl.NumberFormat(BRITISH_ENGLISH, {
  maximumFractionDigits: 0,
});

export const formatCount = (count: number): string =>
  WHOLE_NUMBER.format(count);

const WHOLE_PERCENT_ROUNDED_DOWN = new Intl.NumberFormat(BRITISH_ENGLISH, {
  style: 'percent',
  maximumFractionDigits: 0,
  roundingMode: 'floor',
});

export const formatPercentRoundedDown = (percent: number): string =>
  WHOLE_PERCENT_ROUNDED_DOWN.format(percent / PERCENT_SCALE);

const POUNDS = new Intl.NumberFormat(BRITISH_ENGLISH, {
  style: 'currency',
  currency: 'GBP',
});

export const formatPounds = (pounds: number): string => POUNDS.format(pounds);
