import {
  BuildError,
  fullYearsBetween,
  type Month,
  monthIndex,
  stopBuild,
  tooFewYears,
} from './build-month';
import { CONTINUE_BRAND_LABEL } from './measures';

export enum Company {
  Continue = 'Continue Technologies',
  Tempo = 'Tempo',
  ObjectiveLabs = 'Objective Labs',
  Amaze = 'Amaze Communications',
  Umbra = 'Umbra Digital',
  Koitecc = 'Koitecc Solutions',
  Manulife = 'Manulife',
  Teleperformance = 'Teleperformance',
}

export enum RoleTitle {
  SeniorSoftwareEngineer = 'Senior Software Engineer',
  FullStackSoftwareEngineer = 'Full Stack Software Engineer',
  FrontendSoftwareEngineer = 'Frontend Software Engineer',
  FullStackDeveloper = 'Full Stack Developer',
  AssociateFullStackSoftwareEngineer = 'Associate Full Stack Software Engineer',
  DesktopEngineer = 'Desktop Engineer',
}

export enum Country {
  UnitedKingdom = 'the UK',
  UnitedStates = 'the US',
  Bulgaria = 'Bulgaria',
  Australia = 'Australia',
  Philippines = 'the Philippines',
}

export enum Region {
  UnitedKingdom = 'the UK',
  UnitedStates = 'the US',
  Australia = 'Australia',
  Europe = 'Europe',
  Philippines = 'the Philippines',
}

export enum CountryShortName {
  UnitedKingdom = 'UK',
  UnitedStates = 'US',
  Bulgaria = 'Bulgaria',
  Australia = 'Australia',
  Philippines = 'Philippines',
}

export enum City {
  London = 'London',
}

export enum RoleType {
  Software = 'software',
  Desktop = 'desktop',
}

export enum RoleLine {
  Tempo = 'Front end for a visual IDE, and the Mary’s Land Farm booking app.',
  ObjectiveLabs = 'VISTA, a UI component library shared across client apps.',
  Amaze = 'An internal documentation app, and an encrypted data warehouse that merges customer records from several systems.',
  Umbra = 'NUDGYT, a learning-simulation platform, with self-service setup for organisations.',
  Koitecc = 'RiskGuardIQ, a CMMC risk-management tool.',
  Manulife = 'The quote calculation and reporting back end of CoverMe travel insurance.',
  Teleperformance = 'PowerShell and Bash automation.',
}

export interface Role {
  readonly company: Company;
  readonly title: RoleTitle;
  readonly country: Country;
  readonly city?: City;
  readonly type: RoleType;
  readonly start: Month;
  readonly end?: Month;
  readonly line: string;
}

export const REGION_OF_COUNTRY: Readonly<Record<Country, Region>> = {
  [Country.UnitedKingdom]: Region.UnitedKingdom,
  [Country.UnitedStates]: Region.UnitedStates,
  [Country.Bulgaria]: Region.Europe,
  [Country.Australia]: Region.Australia,
  [Country.Philippines]: Region.Philippines,
};

export const SHORT_NAME_OF_COUNTRY: Readonly<
  Record<Country, CountryShortName>
> = {
  [Country.UnitedKingdom]: CountryShortName.UnitedKingdom,
  [Country.UnitedStates]: CountryShortName.UnitedStates,
  [Country.Bulgaria]: CountryShortName.Bulgaria,
  [Country.Australia]: CountryShortName.Australia,
  [Country.Philippines]: CountryShortName.Philippines,
};

export const continueRoleLine = (brandLabel: string): string =>
  `One e-commerce platform for ${brandLabel} brands.`;

export const CONTINUE_ROLE: Role = {
  company: Company.Continue,
  title: RoleTitle.SeniorSoftwareEngineer,
  country: Country.UnitedKingdom,
  city: City.London,
  type: RoleType.Software,
  start: { year: 2024, month: 10 },
  line: continueRoleLine(CONTINUE_BRAND_LABEL),
};

export const TEMPO_ROLE: Role = {
  company: Company.Tempo,
  title: RoleTitle.FullStackSoftwareEngineer,
  country: Country.UnitedStates,
  type: RoleType.Software,
  start: { year: 2026, month: 4 },
  end: { year: 2026, month: 6 },
  line: RoleLine.Tempo,
};

export const ROLES: ReadonlyArray<Role> = [
  CONTINUE_ROLE,
  TEMPO_ROLE,
  {
    company: Company.ObjectiveLabs,
    title: RoleTitle.FrontendSoftwareEngineer,
    country: Country.Bulgaria,
    type: RoleType.Software,
    start: { year: 2025, month: 8 },
    end: { year: 2025, month: 10 },
    line: RoleLine.ObjectiveLabs,
  },
  {
    company: Company.Amaze,
    title: RoleTitle.FullStackSoftwareEngineer,
    country: Country.Australia,
    type: RoleType.Software,
    start: { year: 2023, month: 12 },
    end: { year: 2025, month: 7 },
    line: RoleLine.Amaze,
  },
  {
    company: Company.Umbra,
    title: RoleTitle.FullStackDeveloper,
    country: Country.Philippines,
    type: RoleType.Software,
    start: { year: 2024, month: 5 },
    end: { year: 2025, month: 1 },
    line: RoleLine.Umbra,
  },
  {
    company: Company.Koitecc,
    title: RoleTitle.FullStackDeveloper,
    country: Country.UnitedStates,
    type: RoleType.Software,
    start: { year: 2024, month: 4 },
    end: { year: 2024, month: 9 },
    line: RoleLine.Koitecc,
  },
  {
    company: Company.Manulife,
    title: RoleTitle.AssociateFullStackSoftwareEngineer,
    country: Country.Philippines,
    type: RoleType.Software,
    start: { year: 2021, month: 8 },
    end: { year: 2023, month: 8 },
    line: RoleLine.Manulife,
  },
  {
    company: Company.Teleperformance,
    title: RoleTitle.DesktopEngineer,
    country: Country.Philippines,
    type: RoleType.Desktop,
    start: { year: 2019, month: 6 },
    end: { year: 2021, month: 6 },
    line: RoleLine.Teleperformance,
  },
];

const earliestStart = (roles: ReadonlyArray<Role>): Month | undefined =>
  roles.reduce<Month | undefined>(
    (earliest, role) =>
      earliest === undefined || monthIndex(role.start) < monthIndex(earliest)
        ? role.start
        : earliest,
    undefined,
  );

export const yearsOfSoftware = (
  roles: ReadonlyArray<Role>,
  buildMonth: Month,
): number => {
  const first = earliestStart(
    roles.filter((role) => role.type === RoleType.Software),
  );
  if (first === undefined) return stopBuild(BuildError.NoSoftwareRole);
  const years = fullYearsBetween(first, buildMonth);
  return years < 1 ? stopBuild(tooFewYears(years)) : years;
};

export const regionsAbroad = (
  roles: ReadonlyArray<Role>,
  home: Country,
): ReadonlyArray<Region> => {
  const visited = roles
    .filter((role) => role.country !== home)
    .map((role) => REGION_OF_COUNTRY[role.country]);
  return Object.values(Region).filter((region) => visited.includes(region));
};
