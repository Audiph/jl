const BUILD_MONTH_FORM = /^(?<year>\d{4})-(?<month>0[1-9]|1[0-2])$/;
const MONTHS_IN_A_YEAR = 12;

export interface Month {
  readonly year: number;
  readonly month: number;
}

export enum BuildError {
  MissingBuildMonth = 'BUILD_MONTH is missing: next.config.ts gives it to the build, in the form YYYY-MM.',
  NoSoftwareRole = 'No role in src/content/roles.ts is of the type software, so the hero has no count of years.',
  NoSoftwareRoleAbroad = 'No software role in src/content/roles.ts is in a country other than the home country, so the hero has no count of years abroad.',
}

export const malformedBuildMonth = (value: string): string =>
  `BUILD_MONTH is "${value}", not a month in the form YYYY-MM.`;

export const tooFewYears = (years: number): string =>
  `The build month gives ${years} full years of software work, and the hero needs at least one: check BUILD_MONTH.`;

export const tooFewYearsAbroad = (years: number): string =>
  `The build month gives ${years} full years of software work abroad, and the hero needs at least one: check BUILD_MONTH.`;

export const stopBuild = (message: string): never => {
  throw new Error(message);
};

export const monthIndex = (month: Month): number =>
  month.year * MONTHS_IN_A_YEAR + month.month;

export const fullYearsBetween = (start: Month, end: Month): number =>
  Math.floor((monthIndex(end) - monthIndex(start)) / MONTHS_IN_A_YEAR);

export const parseBuildMonth = (value: string | undefined): Month => {
  if (value === undefined) return stopBuild(BuildError.MissingBuildMonth);
  const parts = BUILD_MONTH_FORM.exec(value)?.groups;
  if (parts === undefined) return stopBuild(malformedBuildMonth(value));
  return { year: Number(parts.year), month: Number(parts.month) };
};

export const buildMonth = (): Month => parseBuildMonth(process.env.BUILD_MONTH);
