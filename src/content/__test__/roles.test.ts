import { describe, expect, it } from 'vitest';
import {
  Country,
  Region,
  REGION_OF_COUNTRY,
  type Month,
  type Role,
  ROLES,
} from '../roles';

const MONTHS_IN_A_YEAR = 12;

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
}

const ROLE_TABLE: ReadonlyArray<RoleRow> = [
  {
    company: 'Continue Technologies',
    title: 'Full Stack Software Engineer',
    country: 'the UK',
    city: 'London',
    type: 'software',
    first: '2024-10',
    line: 'One e-commerce platform for 40+ brands.',
  },
  {
    company: 'Tempo',
    title: 'Full Stack Software Engineer',
    country: 'the US',
    type: 'software',
    first: '2026-04',
    last: '2026-06',
    line: 'Front end for a visual IDE, and the Mary’s Land Farm booking app.',
  },
  {
    company: 'Objective Labs',
    title: 'Frontend Software Engineer',
    country: 'Bulgaria',
    type: 'software',
    first: '2025-08',
    last: '2025-10',
    line: 'VISTA, a UI component library shared across client apps.',
  },
  {
    company: 'Amaze Communications',
    title: 'Full Stack Software Engineer',
    country: 'Australia',
    type: 'software',
    first: '2023-12',
    last: '2025-07',
    line: 'An internal documentation app, and an encrypted data warehouse that merges customer records from several systems.',
  },
  {
    company: 'Umbra Digital',
    title: 'Full Stack Developer',
    country: 'the Philippines',
    type: 'software',
    first: '2024-05',
    last: '2025-01',
    line: 'NUDGYT, a learning-simulation platform, with self-service setup for organisations.',
  },
  {
    company: 'Koitecc Solutions',
    title: 'Full Stack Developer',
    country: 'the US',
    type: 'software',
    first: '2024-04',
    last: '2024-09',
    line: 'RiskGuardIQ, a CMMC risk-management tool.',
  },
  {
    company: 'Manulife',
    title: 'Associate Full Stack Software Engineer',
    country: 'the Philippines',
    type: 'software',
    first: '2021-08',
    last: '2023-08',
    line: 'The quote calculation and reporting back end of CoverMe travel insurance.',
  },
  {
    company: 'Teleperformance',
    title: 'Desktop Engineer',
    country: 'the Philippines',
    type: 'desktop',
    first: '2019-06',
    last: '2021-06',
    line: 'PowerShell and Bash automation.',
  },
];

const MONTH_DIGITS = 2;

const monthText = (month: Month): string =>
  `${month.year}-${String(month.month).padStart(MONTH_DIGITS, '0')}`;

const rowOf = (role: Role): RoleRow => ({
  company: role.company,
  title: role.title,
  country: role.country,
  ...(role.city === undefined ? {} : { city: role.city }),
  type: role.type,
  first: monthText(role.start),
  ...(role.end === undefined ? {} : { last: monthText(role.end) }),
  line: role.line,
});

const indexOf = (month: Month): number =>
  month.year * MONTHS_IN_A_YEAR + month.month;

const lastIndexOf = (role: Role): number =>
  role.end === undefined ? Number.POSITIVE_INFINITY : indexOf(role.end);

const roleProblems = (roles: ReadonlyArray<Role>): ReadonlyArray<string> => {
  const endsBeforeItStarts = roles
    .filter(
      (role) =>
        role.end !== undefined && lastIndexOf(role) < indexOf(role.start),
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

describe('the eight roles (R-05)', () => {
  it('are the rows of the table "The roles", with their values, newest first', () => {
    expect(ROLES.map(rowOf)).toEqual(ROLE_TABLE);
  });

  it('give the Continue role the brand label, 40+', () => {
    expect(first?.line).toContain('40+');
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
