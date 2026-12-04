import type { Month } from './roles';

const BUILD_MONTH_FORM = /^(?<year>\d{4})-(?<month>0[1-9]|1[0-2])$/;

export enum BuildError {
  MissingBuildMonth = 'BUILD_MONTH is missing: next.config.ts gives it to the build, in the form YYYY-MM.',
}

export const malformedBuildMonth = (value: string): string =>
  `BUILD_MONTH is "${value}", not a month in the form YYYY-MM.`;

export const stopBuild = (message: string): never => {
  throw new Error(message);
};

export const parseBuildMonth = (value: string | undefined): Month => {
  if (value === undefined) return stopBuild(BuildError.MissingBuildMonth);
  const parts = BUILD_MONTH_FORM.exec(value)?.groups;
  if (parts === undefined) return stopBuild(malformedBuildMonth(value));
  return { year: Number(parts.year), month: Number(parts.month) };
};

export const buildMonth = (): Month => parseBuildMonth(process.env.BUILD_MONTH);
