import { describe, expect, it } from 'vitest';
import { monthText } from '../../__test__/helpers/months';
import { rolesAllIn } from '../../__test__/helpers/roles';
import {
  repeatedTechnologies,
  STACK_SEPARATOR,
  STACKS_OF_THE_TABLE,
} from '../../__test__/helpers/stacks';
import {
  BuildError,
  type Month,
  monthIndex,
  tooFewYears,
  tooFewYearsAbroad,
} from '../build-month';
import {
  Company,
  CONTINUE_ROLE,
  Country,
  Region,
  REGION_OF_COUNTRY,
  SHORT_NAME_OF_COUNTRY,
  regionsAbroad,
  type Role,
  RoleLine,
  RoleTitle,
  RoleType,
  ROLES,
  firstSoftwareYear,
  firstSoftwareYearAbroad,
  yearsOfSoftware,
  yearsOfSoftwareAbroad,
} from '../roles';
import { type Stack, Technology } from '../technologies';

type Accepts<Target, Candidate> = [Candidate] extends [Target] ? true : false;

const EMPTY_STACK_ACCEPTED: Accepts<Stack, readonly []> = false;
const ONE_TECHNOLOGY_ACCEPTED: Accepts<Stack, readonly [Technology]> = true;

const DECEMBER_2026: Month = { year: 2026, month: 12 };
const YEARS_IF_DESKTOP_COUNTED = 7;
const YEARS_ABROAD_IN_DECEMBER_2026 = 3;
const YEARS_ABROAD_FROM_DECEMBER_2022 = 4;
const YEARS_ABROAD_OF_AUSTRALIA = 5;
const NO_FULL_YEAR = 0;
const FIRST_YEAR_ABROAD = 2023;
const FIRST_YEAR_ABROAD_OF_AUSTRALIA = 2021;

enum RoleProblem {
  EndsBeforeItStarts = 'ends before it starts',
  NotOneCurrentRole = 'not exactly one role has no last month',
  OutOfSequence = 'is not in the sequence of the last months, newest first',
}

interface RoleRow {
  readonly company: string;
  readonly title: string;
  readonly country: string;
  readonly city?: string;
  readonly type: string;
  readonly first: string;
  readonly last?: string;
  readonly line: string;
  readonly stack: string;
}

const ROLE_TABLE: ReadonlyArray<RoleRow> = [
  {
    company: 'Continue Technologies',
    title: 'Senior Software Engineer',
    country: 'the UK',
    city: 'London',
    type: 'software',
    first: '2024-10',
    line: 'One e-commerce platform for 40+ brands.',
    stack:
      'TypeScript, Next.js, React, SWR, MUI, Express, GraphQL, MongoDB, AWS, Docker, Kubernetes',
  },
  {
    company: 'Tempo',
    title: 'Full Stack Software Engineer',
    country: 'the US',
    type: 'software',
    first: '2026-04',
    last: '2026-06',
    line: 'Front end for a visual IDE, and the Mary’s Land Farm booking app.',
    stack:
      'TypeScript, Next.js, React, shadcn/ui, Tailwind CSS, Supabase, Storybook, Playwright',
  },
  {
    company: 'Objective Labs',
    title: 'Frontend Software Engineer',
    country: 'Bulgaria',
    type: 'software',
    first: '2025-08',
    last: '2025-10',
    line: 'VISTA, a UI component library shared across client apps.',
    stack:
      'TypeScript, Next.js, React, shadcn/ui, Tailwind CSS, Recharts, Nivo, Storybook',
  },
  {
    company: 'Amaze Communications',
    title: 'Full Stack Software Engineer',
    country: 'Australia',
    type: 'software',
    first: '2023-12',
    last: '2025-07',
    line: 'An internal documentation app, and an encrypted data warehouse that merges customer records from several systems.',
    stack:
      'TypeScript, Next.js, React, Lit, Payload CMS, Fastify, Prisma, PostgreSQL, n8n, Docker, Kubernetes, Cloudflare',
  },
  {
    company: 'Umbra Digital',
    title: 'Full Stack Developer',
    country: 'the Philippines',
    type: 'software',
    first: '2024-05',
    last: '2025-01',
    line: 'NUDGYT, a learning-simulation platform, with self-service setup for organisations.',
    stack:
      'TypeScript, Next.js, React, shadcn/ui, Tailwind CSS, Express, MongoDB, PostgreSQL, Docker, DigitalOcean',
  },
  {
    company: 'Koitecc Solutions',
    title: 'Full Stack Developer',
    country: 'the US',
    type: 'software',
    first: '2024-04',
    last: '2024-09',
    line: 'RiskGuardIQ, a CMMC risk-management tool.',
    stack: STACKS_OF_THE_TABLE[5] ?? '',
  },
  {
    company: 'Manulife',
    title: 'Associate Full Stack Software Engineer',
    country: 'the Philippines',
    type: 'software',
    first: '2021-08',
    last: '2023-08',
    line: 'The quote calculation and reporting back end of CoverMe travel insurance.',
    stack:
      'TypeScript, React, Adobe Experience Manager, NestJS, GraphQL, MongoDB, Jest, React Testing Library, WebdriverIO, JMeter, Docker, Azure, Kubernetes',
  },
  {
    company: 'Teleperformance',
    title: 'Desktop Engineer',
    country: 'the Philippines',
    type: 'desktop',
    first: '2019-06',
    last: '2021-06',
    line: 'PowerShell and Bash automation.',
    stack: STACKS_OF_THE_TABLE[7] ?? '',
  },
];

const rowOf = (role: Role): RoleRow => ({
  company: role.company,
  title: role.title,
  country: role.country,
  ...(role.city === undefined ? {} : { city: role.city }),
  type: role.type,
  first: monthText(role.start),
  ...(role.end === undefined ? {} : { last: monthText(role.end) }),
  line: role.line,
  stack: role.stack.join(STACK_SEPARATOR),
});

const lastIndexOf = (role: Role): number =>
  role.end === undefined ? Number.POSITIVE_INFINITY : monthIndex(role.end);

const roleProblems = (roles: ReadonlyArray<Role>): ReadonlyArray<string> => {
  const endsBeforeItStarts = roles
    .filter(
      (role) =>
        role.end !== undefined && lastIndexOf(role) < monthIndex(role.start),
    )
    .map((role) => `${role.company} ${RoleProblem.EndsBeforeItStarts}`);
  const current = roles.filter((role) => role.end === undefined);
  const outOfSequence = roles
    .slice(1)
    .filter((role, index) => {
      const before = roles[index];
      return before !== undefined && lastIndexOf(role) > lastIndexOf(before);
    })
    .map((role) => `${role.company} ${RoleProblem.OutOfSequence}`);
  return endsBeforeItStarts
    .concat(current.length === 1 ? [] : [RoleProblem.NotOneCurrentRole])
    .concat(outOfSequence);
};

const [first, second, ...rest] = ROLES;

describe('the eight roles (R-05), with the stacks of resume R-04', () => {
  it('are the rows of the table "The roles", with their values, newest first', () => {
    expect(ROLES.map(rowOf)).toEqual(ROLE_TABLE);
  });

  it('give the Continue role the brand label, 40+', () => {
    expect(first?.line).toContain('40+');
  });

  it('give the Continue role the title Senior Software Engineer (studies R-10)', () => {
    expect(CONTINUE_ROLE.title).toBe('Senior Software Engineer');
    expect(CONTINUE_ROLE.title).toBe(RoleTitle.SeniorSoftwareEngineer);
    expect(first).toBe(CONTINUE_ROLE);
  });
});

describe('the stack of each role (resume R-04, I-02, I-04)', () => {
  it('has no technology two times', () => {
    expect(ROLES.flatMap((role) => repeatedTechnologies(role.stack))).toEqual(
      [],
    );
  });

  it('refuses an empty stack in the type, and accepts one technology (I-02)', () => {
    expect([EMPTY_STACK_ACCEPTED, ONE_TECHNOLOGY_ACCEPTED]).toEqual([
      false,
      true,
    ]);
  });

  it('a copy of a stack with a technology two times fails', () => {
    expect(
      repeatedTechnologies([...CONTINUE_ROLE.stack, Technology.React]),
    ).toEqual([Technology.React]);
  });
});

describe('the sequence of the roles (I-01)', () => {
  it('each ends in or after its start, one is current, and they go newest first', () => {
    expect(roleProblems(ROLES)).toEqual([]);
  });

  it('a copy with two roles in the incorrect sequence fails', () => {
    const [third, ...others] = rest;
    const swapped = [first, third, second, ...others].filter(
      (role): role is Role => role !== undefined,
    );
    expect(roleProblems(swapped)).toEqual([
      `${second?.company} ${RoleProblem.OutOfSequence}`,
    ]);
  });

  it('a copy with a role that ends before it starts fails', () => {
    const oldest = ROLES.at(-1);
    const changed = ROLES.map((role) =>
      role === oldest
        ? {
            ...role,
            end: { year: role.start.year - 1, month: role.start.month },
          }
        : role,
    );
    expect(roleProblems(changed)).toEqual([
      `${oldest?.company} ${RoleProblem.EndsBeforeItStarts}`,
    ]);
  });

  it('a copy with two current roles fails', () => {
    const changed = ROLES.map((role) =>
      role === second ? { ...role, end: undefined } : role,
    );
    expect(roleProblems(changed)).toEqual([RoleProblem.NotOneCurrentRole]);
  });

  it('a copy with a role that ends in the month it starts passes', () => {
    const changed = ROLES.map((role) =>
      role === second ? { ...role, start: role.end ?? role.start } : role,
    );
    expect(roleProblems(changed)).toEqual([]);
  });
});

describe('the region of each country (I-07)', () => {
  it('puts Bulgaria in Europe, and gives each other country its own region', () => {
    expect(REGION_OF_COUNTRY).toEqual({
      [Country.UnitedKingdom]: Region.UnitedKingdom,
      [Country.UnitedStates]: Region.UnitedStates,
      [Country.Bulgaria]: Region.Europe,
      [Country.Australia]: Region.Australia,
      [Country.Philippines]: Region.Philippines,
    });
  });
});

describe('the short name of each country (home-sections I-02)', () => {
  it('names the UK and the US by their letters, and each other country without its article', () => {
    expect(SHORT_NAME_OF_COUNTRY).toEqual({
      [Country.UnitedKingdom]: 'UK',
      [Country.UnitedStates]: 'US',
      [Country.Bulgaria]: 'Bulgaria',
      [Country.Australia]: 'Australia',
      [Country.Philippines]: 'Philippines',
    });
  });
});

describe('the full years of software work (R-02)', () => {
  it.each([
    [2026, 12, 5],
    [2027, 7, 5],
    [2027, 8, 6],
    [2032, 8, 11],
  ])('a build in %i-%i gives %i', (year, month, years) => {
    expect(yearsOfSoftware(ROLES, { year, month })).toBe(years);
  });

  it('a build in 2022-07, a count of 0, stops the build with an error that names BUILD_MONTH', () => {
    expect(() => yearsOfSoftware(ROLES, { year: 2022, month: 7 })).toThrow(
      tooFewYears(0),
    );
    expect(tooFewYears(0)).toContain('BUILD_MONTH');
  });

  it('stops the build with an error that names the roles when no role is of the type software', () => {
    const desktopOnly = ROLES.map((role) => ({
      ...role,
      type: RoleType.Desktop,
    }));
    expect(() => yearsOfSoftware(desktopOnly, DECEMBER_2026)).toThrow(
      BuildError.NoSoftwareRole,
    );
    expect(() => yearsOfSoftware([], DECEMBER_2026)).toThrow(
      BuildError.NoSoftwareRole,
    );
  });

  it('counts from the earliest software role, not the desktop role before it', () => {
    const withoutDesktop = ROLES.filter(
      (role) => role.type === RoleType.Software,
    );
    expect(yearsOfSoftware(withoutDesktop, DECEMBER_2026)).toBe(
      yearsOfSoftware(ROLES, DECEMBER_2026),
    );
    const desktopAsSoftware = ROLES.map((role) =>
      role.type === RoleType.Desktop
        ? { ...role, type: RoleType.Software }
        : role,
    );
    expect(yearsOfSoftware(desktopAsSoftware, DECEMBER_2026)).toBe(
      YEARS_IF_DESKTOP_COUNTED,
    );
  });
});

const roleIn = (country: Country): Role => ({
  company: Company.Amaze,
  title: RoleTitle.FullStackSoftwareEngineer,
  country,
  type: RoleType.Software,
  start: { year: 2026, month: 7 },
  end: { year: 2026, month: 8 },
  line: RoleLine.Amaze,
  stack: [Technology.TypeScript],
});

describe('the first year of software work (resume R-03)', () => {
  it('is 2021, the start of the earliest software role, not 2019 of the desktop role', () => {
    expect(firstSoftwareYear(ROLES)).toBe(2021);
  });

  it('stops the build when no role is of the type software', () => {
    expect(() => firstSoftwareYear([])).toThrow(BuildError.NoSoftwareRole);
  });
});

const softwareRoleAbroadFrom = (start: Month): Role => ({
  ...roleIn(Country.UnitedStates),
  start,
  end: start,
});

describe('the full years of software work abroad', () => {
  it.each([
    [2026, 12, 3],
    [2027, 11, 3],
    [2027, 12, 4],
    [2033, 12, 10],
  ])('a build in %i-%i gives %i', (year, month, years) => {
    expect(
      yearsOfSoftwareAbroad(ROLES, Country.Philippines, { year, month }),
    ).toBe(years);
  });

  it('a build in 2024-11, a count of 0, stops the build with an error that names BUILD_MONTH', () => {
    expect(() =>
      yearsOfSoftwareAbroad(ROLES, Country.Philippines, {
        year: 2024,
        month: 11,
      }),
    ).toThrow(tooFewYearsAbroad(NO_FULL_YEAR));
    expect(tooFewYearsAbroad(NO_FULL_YEAR)).toContain('BUILD_MONTH');
    expect(tooFewYearsAbroad(NO_FULL_YEAR)).not.toBe(tooFewYears(NO_FULL_YEAR));
  });

  it('counts from a software role abroad that starts before the others', () => {
    expect(
      yearsOfSoftwareAbroad(
        [softwareRoleAbroadFrom({ year: 2022, month: 12 }), ...ROLES],
        Country.Philippines,
        DECEMBER_2026,
      ),
    ).toBe(YEARS_ABROAD_FROM_DECEMBER_2022);
  });

  it('does not count a desktop role abroad, though it starts before the others', () => {
    const desktopRoleAbroad: Role = {
      ...softwareRoleAbroadFrom({ year: 2020, month: 1 }),
      type: RoleType.Desktop,
    };
    expect(
      yearsOfSoftwareAbroad(
        [desktopRoleAbroad, ...ROLES],
        Country.Philippines,
        DECEMBER_2026,
      ),
    ).toBe(YEARS_ABROAD_IN_DECEMBER_2026);
  });

  it('does not count the software role at home, which starts in 2021', () => {
    expect(
      yearsOfSoftwareAbroad(ROLES, Country.Philippines, DECEMBER_2026),
    ).toBeLessThan(yearsOfSoftware(ROLES, DECEMBER_2026));
  });

  it('follows the home country: with Australia as home, the role in the Philippines of 2021 is abroad', () => {
    expect(yearsOfSoftwareAbroad(ROLES, Country.Australia, DECEMBER_2026)).toBe(
      YEARS_ABROAD_OF_AUSTRALIA,
    );
  });

  it('stops the build with an error that names the roles when no software role is abroad', () => {
    expect(() =>
      yearsOfSoftwareAbroad(
        rolesAllIn(Country.Philippines),
        Country.Philippines,
        DECEMBER_2026,
      ),
    ).toThrow(BuildError.NoSoftwareRoleAbroad);
    expect(() =>
      yearsOfSoftwareAbroad([], Country.Philippines, DECEMBER_2026),
    ).toThrow(BuildError.NoSoftwareRoleAbroad);
  });
});

describe('the first year of software work abroad', () => {
  it('is 2023, the start of the earliest software role in a country other than the Philippines', () => {
    expect(firstSoftwareYearAbroad(ROLES, Country.Philippines)).toBe(
      FIRST_YEAR_ABROAD,
    );
  });

  it('is 2021 with Australia as home, the start of the role in the Philippines', () => {
    expect(firstSoftwareYearAbroad(ROLES, Country.Australia)).toBe(
      FIRST_YEAR_ABROAD_OF_AUSTRALIA,
    );
  });

  it('stops the build when no software role is abroad', () => {
    expect(() => firstSoftwareYearAbroad([], Country.Philippines)).toThrow(
      BuildError.NoSoftwareRoleAbroad,
    );
  });
});

describe('the regions of the roles abroad (R-03)', () => {
  it('are the UK, the US, Australia and Europe, each one time, without the Philippines', () => {
    expect(regionsAbroad(ROLES, Country.Philippines)).toEqual([
      Region.UnitedKingdom,
      Region.UnitedStates,
      Region.Australia,
      Region.Europe,
    ]);
  });

  it.each([
    ['a second role in Australia', Country.Australia],
    ['a role in the Philippines', Country.Philippines],
  ])('do not change with %s', (_name, country) => {
    expect(
      regionsAbroad([roleIn(country), ...ROLES], Country.Philippines),
    ).toEqual(regionsAbroad(ROLES, Country.Philippines));
  });

  it('follow the sequence of the Region declaration, not the sequence of the roles', () => {
    expect(regionsAbroad(ROLES.toReversed(), Country.Philippines)).toEqual(
      regionsAbroad(ROLES, Country.Philippines),
    );
  });

  it('leave out the region of the home country, whichever it is', () => {
    expect(regionsAbroad(ROLES, Country.UnitedStates)).toEqual([
      Region.UnitedKingdom,
      Region.Australia,
      Region.Europe,
      Region.Philippines,
    ]);
  });
});
