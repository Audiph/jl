import type { Month } from '../../content/build-month';

const MONTH_DIGITS = 2;

export const monthText = (month: Month): string =>
  `${month.year}-${String(month.month).padStart(MONTH_DIGITS, '0')}`;
