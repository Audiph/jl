export const BRITISH_ENGLISH = 'en-GB';

const WHOLE_NUMBER = new Intl.NumberFormat(BRITISH_ENGLISH, {
  maximumFractionDigits: 0,
});

export const formatCount = (count: number): string =>
  WHOLE_NUMBER.format(count);

export const PERCENT_SCALE = 100;

const WHOLE_PERCENT_ROUNDED_DOWN = new Intl.NumberFormat(BRITISH_ENGLISH, {
  style: 'percent',
  maximumFractionDigits: 0,
  roundingMode: 'floor',
});

export const formatPercentRoundedDown = (percent: number): string =>
  WHOLE_PERCENT_ROUNDED_DOWN.format(percent / PERCENT_SCALE);
