export const BRITISH_ENGLISH = 'en-GB';

const WHOLE_NUMBER = new Intl.NumberFormat(BRITISH_ENGLISH, {
  maximumFractionDigits: 0,
});

export const formatCount = (count: number): string =>
  WHOLE_NUMBER.format(count);

const PERCENT_SIGN = '%';

export const formatPercentRoundedDown = (percent: number): string =>
  `${formatCount(Math.floor(percent))}${PERCENT_SIGN}`;
