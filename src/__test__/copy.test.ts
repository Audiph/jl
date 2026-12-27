import { describe, expect, it } from 'vitest';
import { PROFILE } from '../content/profile';
import {
  RoleType,
  yearsOfSoftware,
  yearsOfSoftwareAbroad,
} from '../content/roles';
import { HERO_BODY } from './helpers/hero';
import { studyOf } from './helpers/studies';
import { CONTINUE_BRAND_COUNT, RAVEL_MEASURES } from '../content/measures';
import {
  City,
  CONTINUE_ROLE,
  Country,
  Region,
  type Role,
  ROLES,
  TEMPO_ROLE,
} from '../content/roles';
import {
  Client,
  type Study,
  STUDIES,
  StudyKind,
  StudySlug,
  StudyUrl,
} from '../content/studies';
import { Technology } from '../content/technologies';
import { STUDY_BODIES } from '../content/study-bodies';
import { EDUCATION } from '../content/education';
import { BuildError } from '../content/build-month';
import { ProfileUrl } from '../content/profile';
import { SITE_URL } from '../site';
import { formatCount, formatPercentRoundedDown } from '../format';
import { studyRoute } from '../routes';
import {
  CAPTURE_ALT,
  ContactText,
  StudyText,
  studyDates,
  studyFacts,
  studyParts,
  countText,
  ExperienceText,
  HowIWorkText,
  roleLocation,
  rolesCount,
  roleWhere,
  countWords,
  continueDescription,
  educationLine,
  footerLine,
  heroBody,
  homeDescription,
  IconText,
  marysLandFarmDescription,
  nameAndRole,
  PageTitle,
  resumeDescription,
  STUDY_DESCRIPTIONS,
  titleTemplate,
  HeroText,
  LinkLabel,
  listWithAnd,
  MonthName,
  monthName,
  noMonthName,
  resumeLocation,
  resumeSummary,
  ResumeText,
  roleMonths,
  roleYears,
  splitWords,
  stackText,
  urlText,
  valueText,
  wordCountLabel,
  WORK_ENTRY_VALUES,
  workMetaLine,
  yearsLabel,
} from '../copy';

const HEADLINE_WORDS = 13;
const THREE = 3;
const COUNTS_SHOWN_AS_WORDS = 10;
const FIVE_YEARS = 5;
const THREE_YEARS_ABROAD = 3;
const TWELVE_YEARS = 12;
const SEVEN_YEARS_ABROAD = 7;
const ELEVEN_YEARS_ABROAD = 11;

describe('the word count of a dimension line', () => {
  it('counts the 13 words of the headline', () => {
    expect(countWords(HeroText.Headline)).toBe(HEADLINE_WORDS);
  });

  it('counts words split by any run of spaces, and ignores the spaces at the ends', () => {
    expect(countWords('  one\ttwo \n three ')).toBe(THREE);
  });

  it('splits a text into its words, with no empty word for the spaces (motion-foundation R-12)', () => {
    expect(splitWords('  one\ttwo \n three ')).toEqual(['one', 'two', 'three']);
    expect(splitWords('   ')).toEqual([]);
  });

  it('counts no word in an empty text', () => {
    expect(countWords('   ')).toBe(0);
  });

  it('labels a count with the word "words"', () => {
    expect(wordCountLabel(HEADLINE_WORDS)).toBe('13 words');
  });
});

describe('the hero body (R-01, R-02, R-03)', () => {
  it('is the sentence of the first screen for five years, three of them abroad, and the four regions', () => {
    expect(
      heroBody(PROFILE, FIVE_YEARS, THREE_YEARS_ABROAD, [
        Region.UnitedKingdom,
        Region.UnitedStates,
        Region.Australia,
        Region.Europe,
      ]),
    ).toBe(HERO_BODY);
  });

  it('takes the years, the years abroad, the regions and the country from its arguments', () => {
    expect(
      heroBody(
        { ...PROFILE, country: Country.Australia },
        TWELVE_YEARS,
        SEVEN_YEARS_ABROAD,
        [Region.Europe, Region.Philippines],
      ),
    ).toBe(
      'I’m Jeff Lagarde, a full stack engineer. 12 years of production TypeScript, seven of them for remote teams in Europe and the Philippines. I work from Australia, UTC+8.',
    );
  });

  it('shows the years abroad as a word with no capital up to ten, and as digits above ten', () => {
    expect(
      heroBody(PROFILE, TWELVE_YEARS, ELEVEN_YEARS_ABROAD, [Region.Europe]),
    ).toContain(
      '12 years of production TypeScript, 11 of them for remote teams',
    );
    expect(heroBody(PROFILE, TWELVE_YEARS, 1, [Region.Europe])).toContain(
      '12 years of production TypeScript, one of them for remote teams',
    );
  });

  it.each([
    [1, 'One'],
    [6, 'Six'],
    [10, 'Ten'],
    [11, '11'],
    [12, '12'],
  ])('shows %i years as %s', (years, label) => {
    expect(yearsLabel(years)).toBe(label);
  });

  it('shows each count from one to ten as a word with a capital', () => {
    expect(
      Array.from({ length: COUNTS_SHOWN_AS_WORDS }, (_unused, index) =>
        yearsLabel(index + 1),
      ),
    ).toEqual([
      'One',
      'Two',
      'Three',
      'Four',
      'Five',
      'Six',
      'Seven',
      'Eight',
      'Nine',
      'Ten',
    ]);
  });

  it.each([
    [['the UK'], 'the UK'],
    [['the UK', 'the US'], 'the UK and the US'],
    [['the UK', 'the US', 'Europe'], 'the UK, the US and Europe'],
  ])(
    'lists %j with commas, and "and" before the last with no comma',
    (items, text) => {
      expect(listWithAnd(items)).toBe(text);
    },
  );
});

const membersWithoutTheName = (name: string): ReadonlyArray<string> =>
  [{ member: 'LinkLabel.Home', holdsName: LinkLabel.Home === name }]
    .filter((entry) => !entry.holdsName)
    .map((entry) => entry.member);

describe('the name in copy.ts (I-05)', () => {
  it('LinkLabel.Home is the name of the profile', () => {
    expect(membersWithoutTheName(PROFILE.name)).toEqual([]);
  });

  it('a profile with a different name fails', () => {
    expect(membersWithoutTheName('Marc Lagarde')).toEqual(['LinkLabel.Home']);
  });
});

const TWO_YEAR_ROLE: Role = {
  ...TEMPO_ROLE,
  start: { year: 2024, month: 3 },
  end: { year: 2025, month: 7 },
};

describe('the meta line of a work entry (work R-03)', () => {
  it('is the client and the years, with "built at" the company for a client of the employer and "my own product" for ravel', () => {
    expect(STUDIES.map(workMetaLine)).toEqual([
      'Continue, 2024 to now',
      'Mary’s Land Farm, built at Tempo, 2026',
      'ravel, my own product, 2026',
    ]);
  });

  it('gives "Y1 to Y2" for a role over two years', () => {
    const farm = studyOf(StudySlug.MarysLandFarm);
    expect(
      workMetaLine({
        ...farm,
        kind: StudyKind.EmployerClient,
        role: TWO_YEAR_ROLE,
      }),
    ).toBe('Mary’s Land Farm, built at Tempo, 2024 to 2025');
  });

  it('gives the years of the role of the employer for its product, with no "built at"', () => {
    expect(
      workMetaLine({
        ...studyOf(StudySlug.Continue),
        kind: StudyKind.EmployerProduct,
        role: TWO_YEAR_ROLE,
      }),
    ).toBe('Continue, 2024 to 2025');
  });

  it('gives the start year of Jeff’s own product', () => {
    expect(
      workMetaLine({
        ...studyOf(StudySlug.Ravel),
        kind: StudyKind.OwnProduct,
        role: undefined,
        start: { year: 2027, month: 1 },
      }),
    ).toBe('ravel, my own product, 2027');
  });
});

describe('the years and the months of a role (work R-03, R-04)', () => {
  it.each([
    [CONTINUE_ROLE, '2024 to now', 'Oct 2024 to now'],
    [TEMPO_ROLE, '2026', 'Apr to Jun 2026'],
    [TWO_YEAR_ROLE, '2024 to 2025', 'Mar 2024 to Jul 2025'],
  ])('a role gives its years and its months', (role, years, months) => {
    expect([roleYears(role), roleMonths(role)]).toEqual([years, months]);
  });

  it('names each month by its short English name', () => {
    expect(
      Array.from({ length: Object.values(MonthName).length }, (_, index) =>
        monthName({ year: 2026, month: index + 1 }),
      ).join(' '),
    ).toBe('Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec');
  });

  it.each([0, 13])('stops the build on the month %i', (month) => {
    expect(() => monthName({ year: 2026, month })).toThrow(noMonthName(month));
    expect(noMonthName(month)).toBe(
      `A role has the month ${month}, and a month is 1 to 12: check src/content/roles.ts.`,
    );
  });
});

describe('the value of a work entry (work R-04, I-06)', () => {
  it('counts the two numbers from the content, and not the farm', () => {
    expect(
      Object.values(WORK_ENTRY_VALUES).map((value) =>
        typeof value === 'string' ? null : value.count,
      ),
    ).toEqual([CONTINUE_BRAND_COUNT, null, RAVEL_MEASURES.tests]);
  });

  it('formats a count with the group separator of en-GB, and as a whole number', () => {
    expect(formatCount(2_048)).toBe('2,048');
    expect(formatCount(125_000)).toBe('125,000');
    expect(formatCount(40)).toBe('40');
    expect(formatCount(0)).toBe('0');
    expect(formatCount(2.6)).toBe('3');
  });

  it('writes a count with the words after it', () => {
    expect(countText({ count: 12_000, after: ' tests' })).toBe('12,000 tests');
    expect(valueText({ count: 7, after: '+ brands' })).toBe('7+ brands');
    expect(valueText('Apr to Jun 2026')).toBe('Apr to Jun 2026');
  });
});

describe('the route of a study (work R-02)', () => {
  it('is /work/ and the slug', () => {
    expect(Object.values(StudySlug).map(studyRoute)).toEqual([
      '/work/continue',
      '/work/marys-land-farm',
      '/work/ravel',
    ]);
  });
});

const ROLE_LOCATIONS: ReadonlyArray<string> = [
  'London, remote',
  'US, remote',
  'Bulgaria, remote',
  'Australia, remote',
  'Philippines',
  'US, remote',
  'Philippines',
  'Philippines',
];

const ROLE_COMPANIES: ReadonlyArray<string> = [
  'Continue Technologies',
  'Tempo',
  'Objective Labs',
  'Amaze Communications',
  'Umbra Digital',
  'Koitecc Solutions',
  'Manulife',
  'Teleperformance',
];

describe('the location of a role (home-sections R-05)', () => {
  it('gives each role of the roles table its location, in the sequence of ROLES', () => {
    expect(ROLES.map((role) => roleLocation(role, PROFILE.country))).toEqual(
      ROLE_LOCATIONS,
    );
  });

  it('gives a role in the Philippines with a city its city, with no remote', () => {
    const philippineRole = ROLES.find(
      (role) => role.country === Country.Philippines,
    );
    expect(
      philippineRole === undefined
        ? null
        : roleLocation(
            { ...philippineRole, city: City.London },
            PROFILE.country,
          ),
    ).toBe('London');
  });

  it('follows the home country it is given: from the UK, London is not remote and the Philippines is', () => {
    expect(
      ROLES.map((role) => roleLocation(role, Country.UnitedKingdom)),
    ).toEqual([
      'London',
      'US, remote',
      'Bulgaria, remote',
      'Australia, remote',
      'Philippines, remote',
      'US, remote',
      'Philippines, remote',
      'Philippines, remote',
    ]);
  });

  it('writes the company before the location', () => {
    expect(ROLES.map((role) => roleWhere(role, PROFILE.country))).toEqual(
      ROLE_COMPANIES.map(
        (company, index) => `${company}, ${ROLE_LOCATIONS[index]}`,
      ),
    );
  });
});

describe('the count of the roles (home-sections R-04, R-06)', () => {
  it('counts the roles it is given, with the word roles after the number', () => {
    expect(countText(rolesCount(ROLES))).toBe('8 roles');
    expect(countText(rolesCount(ROLES.slice(0, THREE)))).toBe('3 roles');
  });
});

describe('the coverage as a whole percent (home-sections R-02, D3)', () => {
  it.each([
    [99.6, '99%'],
    [100, '100%'],
    [0.4, '0%'],
  ])('%f gives %s, rounded down', (percent, text) => {
    expect(formatPercentRoundedDown(percent)).toBe(text);
  });
});

describe('the words of the three sections (home-sections R-01, R-03, R-07, R-09)', () => {
  it('are those of the Copy table', () => {
    expect(Object.values(HowIWorkText)).toEqual([
      'How I work',
      'I write the spec before the code. Every feature of ravel has one, with the checks that say it’s done.',
      'My hours are flexible. I set them to overlap with your team’s day.',
      'I use Claude Code every day, under written conventions and a review step it can’t skip.',
    ]);
    expect(Object.values(ExperienceText)).toEqual([
      'Experience',
      'Some of these were part-time contracts that ran in parallel.',
      'roles',
      'remote',
      'Full résumé',
    ]);
    expect(Object.values(ContactText)).toEqual([
      'Write to me',
      'I’m open to contracts and full-time remote roles. Tell me what you’re building and where it hurts.',
      'Copy address',
      'Copied',
      'Select the address to copy it.',
    ]);
    expect([LinkLabel.GitHub, LinkLabel.LinkedIn]).toEqual([
      'GitHub',
      'LinkedIn',
    ]);
  });

  it('the heading of Contact is the label of the header link that goes to it', () => {
    expect(ContactText.Heading).toBe(LinkLabel.WriteToMe);
  });
});

describe('the words of a study page (studies R-03 to R-06)', () => {
  it('are those of the spec', () => {
    expect(Object.values(StudyText)).toEqual([
      'The problem',
      'What I built',
      'The decision',
      'The result',
      'Role',
      'Client',
      'Dates',
      'Stack',
      'Site',
      'My own product',
      'A live store',
      'Next study',
    ]);
  });

  it('give each capture the text alternative of R-03', () => {
    expect(CAPTURE_ALT).toEqual({
      [StudySlug.Continue]: 'The home page of one Continue store',
      [StudySlug.MarysLandFarm]:
        'The home page of the Mary’s Land Farm booking site',
      [StudySlug.Ravel]:
        'ravel’s player message in a Discord channel, with its buttons',
    });
  });
});

const factsTable = (study: Study): ReadonlyArray<ReadonlyArray<string>> =>
  studyFacts(study).map((fact) =>
    fact.href === undefined
      ? [fact.label, fact.value]
      : [fact.label, fact.value, fact.href],
  );

const OWN_STUDY_WITH_A_LINK: Study = {
  slug: StudySlug.Ravel,
  kind: StudyKind.OwnProduct,
  title: 'A title',
  client: Client.Ravel,
  start: { year: 2026, month: 11 },
  stack: [Technology.TypeScript],
  url: StudyUrl.MarysLandFarm,
};

describe('the facts of each study (studies R-03, R-04)', () => {
  it('Continue: the senior role at Continue Technologies, its months, its stack, and the store as A live store', () => {
    expect(factsTable(studyOf(StudySlug.Continue))).toEqual([
      ['Role', 'Senior Software Engineer, Continue Technologies'],
      ['Client', 'Continue'],
      ['Dates', 'Oct 2024 to now'],
      [
        'Stack',
        'TypeScript, Next.js, React, SWR, MUI, Express, GraphQL, MongoDB, AWS, Docker, Kubernetes',
      ],
      ['Site', 'A live store', StudyUrl.Continue],
    ]);
  });

  it('Mary’s Land Farm: the role at Tempo, its months, React and Supabase, and the host of the site', () => {
    expect(factsTable(studyOf(StudySlug.MarysLandFarm))).toEqual([
      ['Role', 'Full Stack Software Engineer, Tempo'],
      ['Client', 'Mary’s Land Farm'],
      ['Dates', 'Apr to Jun 2026'],
      ['Stack', 'React, Supabase'],
      ['Site', 'it.maryslandfarm.com', StudyUrl.MarysLandFarm],
    ]);
  });

  it('ravel: my own product, from its start month to now, and no Site', () => {
    expect(factsTable(studyOf(StudySlug.Ravel))).toEqual([
      ['Role', 'My own product'],
      ['Client', 'ravel'],
      ['Dates', 'Nov 2026 to now'],
      [
        'Stack',
        'TypeScript, Node.js, discord.js, FFmpeg, yt-dlp, SQLite, Prisma, Fastify, Vitest',
      ],
    ]);
  });

  it('gives the host of its link to a study that is not the product of the employer', () => {
    expect(studyFacts(OWN_STUDY_WITH_A_LINK).at(-1)).toEqual({
      label: StudyText.Site,
      value: 'it.maryslandfarm.com',
      href: StudyUrl.MarysLandFarm,
    });
  });

  it('takes the dates of an employer study from its role, not its start', () => {
    const continueStudy = studyOf(StudySlug.Continue);
    expect(
      studyDates({ ...continueStudy, start: { year: 2020, month: 1 } }),
    ).toBe('Oct 2024 to now');
  });
});

describe('the parts of a study, in sequence (studies R-05)', () => {
  it('are the problem, what I built, the decision and the result, and leave out a decision that is missing', () => {
    expect(
      Object.values(StudySlug).map((slug) =>
        studyParts(STUDY_BODIES[slug]).map((part) => part.heading),
      ),
    ).toEqual([
      ['The problem', 'What I built', 'The decision', 'The result'],
      ['The problem', 'What I built', 'The result'],
      ['The problem', 'What I built', 'The decision', 'The result'],
    ]);
  });
});

const MANULIFE_INDEX = 6;
const AMAZE_INDEX = 3;

describe('the summary of the résumé (resume R-03)', () => {
  it('gives the first year of software work, the first year abroad and the regions abroad, from the roles', () => {
    expect(resumeSummary(ROLES, PROFILE.country)).toBe(
      'I have written production TypeScript since 2021, and since 2023 for remote teams in the UK, the US, Australia and Europe.',
    );
  });

  it('gives 2020 for a copy whose earliest software role starts in 2020', () => {
    const earlier = ROLES.map((role, index) =>
      index === MANULIFE_INDEX
        ? { ...role, start: { year: 2020, month: 3 } }
        : role,
    );
    expect(resumeSummary(earlier, PROFILE.country)).toContain(
      'since 2020, and since 2023 for remote teams',
    );
  });

  it('gives 2022 as the first year abroad for a copy whose earliest role abroad starts in 2022', () => {
    const earlierAbroad = ROLES.map((role, index) =>
      index === AMAZE_INDEX
        ? { ...role, start: { year: 2022, month: 9 } }
        : role,
    );
    expect(resumeSummary(earlierAbroad, PROFILE.country)).toContain(
      'since 2021, and since 2022 for remote teams',
    );
  });

  it('stops the build with the error of no software role abroad', () => {
    const allAtHome = ROLES.map((role) => ({
      ...role,
      country: PROFILE.country,
    }));
    expect(() => resumeSummary(allAtHome, PROFILE.country)).toThrow(
      BuildError.NoSoftwareRoleAbroad,
    );
  });

  it('does not count the desktop role, which starts in 2019', () => {
    expect(resumeSummary(ROLES, PROFILE.country)).not.toContain('2019');
  });

  it('stops the build with the error of no software role', () => {
    const desktopOnly = ROLES.map((role) => ({
      ...role,
      type: RoleType.Desktop,
    }));
    expect(() => resumeSummary(desktopOnly, PROFILE.country)).toThrow(
      BuildError.NoSoftwareRole,
    );
  });
});

describe('the top of the résumé (resume R-02)', () => {
  it('gives the role line and the place with the time zone', () => {
    expect(ResumeText.Role).toBe('Full stack engineer');
    expect(resumeLocation(PROFILE)).toBe('Philippines, UTC+8');
  });

  it('gives the text of each link from its URL, with no scheme, no first www. and no last slash', () => {
    expect([
      `https://www.${urlText(SITE_URL)}`,
      `https://${urlText(ProfileUrl.GitHub)}`,
      `https://www.${urlText(ProfileUrl.LinkedIn)}/`,
    ]).toEqual([SITE_URL, ProfileUrl.GitHub, ProfileUrl.LinkedIn]);
    expect(
      [SITE_URL, ProfileUrl.GitHub, ProfileUrl.LinkedIn]
        .map(urlText)
        .filter(
          (text) =>
            text.includes('://') ||
            text.startsWith('www.') ||
            text.endsWith('/'),
        ),
    ).toEqual([]);
  });

  it('removes only the first www. and only the last slash', () => {
    expect(urlText('http://www.www.example.com/a//')).toBe(
      'www.example.com/a/',
    );
    expect(urlText('mailto:hello@example.com')).toBe(
      'mailto:hello@example.com',
    );
  });
});

describe('the education line and the stack text (resume R-04, R-06)', () => {
  it('is BS Computer Engineering, AMA Computer College, 2019', () => {
    expect(educationLine(EDUCATION)).toBe(
      'BS Computer Engineering, AMA Computer College, 2019',
    );
  });

  it('joins a stack with a comma and a space, in its sequence', () => {
    expect(stackText(CONTINUE_ROLE.stack)).toBe(
      'TypeScript, Next.js, React, SWR, MUI, Express, GraphQL, MongoDB, AWS, Docker, Kubernetes',
    );
  });
});

const BUILD_MONTH_OF_2026 = { year: 2026, month: 12 };
const BUILD_MONTH_OF_2027 = { year: 2027, month: 12 };
const FIFTY_BRANDS = 50;
const YEAR_2026 = 2026;
const YEAR_2027 = 2027;

describe('the titles of the pages (launch-meta R-01)', () => {
  it('puts " · Jeff Lagarde" after the title of a page', () => {
    expect(titleTemplate(PROFILE.name)).toBe('%s · Jeff Lagarde');
  });

  it('gives / the name and the role, and /resume "Résumé"', () => {
    expect(nameAndRole(PROFILE.name)).toBe('Jeff Lagarde, full stack engineer');
    expect(PageTitle.Resume).toBe('Résumé');
  });

  it('takes the name from the profile', () => {
    expect(titleTemplate('Marc Lagarde')).toBe('%s · Marc Lagarde');
    expect(nameAndRole('Marc Lagarde')).toBe(
      'Marc Lagarde, full stack engineer',
    );
  });
});

describe('the descriptions of the pages (launch-meta R-02)', () => {
  it('gives / the headline and the two counts of years of the hero, from the build month', () => {
    expect(
      homeDescription(
        yearsOfSoftware(ROLES, BUILD_MONTH_OF_2026),
        yearsOfSoftwareAbroad(ROLES, PROFILE.country, BUILD_MONTH_OF_2026),
      ),
    ).toBe(
      'I build web products from the database schema to the last hover state. Five years of production TypeScript, three of them for remote teams.',
    );
  });

  it('says "Six years" and "four of them" in a build of December 2027', () => {
    expect(
      homeDescription(
        yearsOfSoftware(ROLES, BUILD_MONTH_OF_2027),
        yearsOfSoftwareAbroad(ROLES, PROFILE.country, BUILD_MONTH_OF_2027),
      ),
    ).toContain(
      'Six years of production TypeScript, four of them for remote teams.',
    );
  });

  it('gives each study its description, with the brand count and the Tempo year from the content', () => {
    expect(STUDY_DESCRIPTIONS).toEqual({
      [StudySlug.Continue]:
        'How one e-commerce platform serves more than 40 brands, each with its own look.',
      [StudySlug.MarysLandFarm]:
        'A booking and QR ticket app for Mary’s Land Farm, built at Tempo in 2026.',
      [StudySlug.Ravel]:
        'ravel is my own Discord music bot: one player message, and a queue that is still there after a deploy.',
    });
  });

  it('follows a brand count of 50, and a Tempo role that starts in another year', () => {
    expect(continueDescription(FIFTY_BRANDS)).toBe(
      'How one e-commerce platform serves more than 50 brands, each with its own look.',
    );
    expect(
      marysLandFarmDescription({
        ...TEMPO_ROLE,
        start: { year: YEAR_2027, month: 1 },
      }),
    ).toBe(
      'A booking and QR ticket app for Mary’s Land Farm, built at Tempo in 2027.',
    );
  });

  it('gives /resume the name and the role', () => {
    expect(resumeDescription(PROFILE.name)).toBe(
      'The roles, dates and stack of Jeff Lagarde, full stack engineer. Print it or download the PDF.',
    );
  });
});

describe('the letters of the icon (launch-meta R-05)', () => {
  it('are "jl"', () => {
    expect(IconText.Letters).toBe('jl');
  });
});

describe('the line of the footer (launch-meta R-11)', () => {
  it('gives the year it is given, then the name', () => {
    expect(footerLine(PROFILE.name, YEAR_2026)).toBe(
      '© 2026 Jeff Lagarde. The code of this site is public to read.',
    );
    expect(footerLine(PROFILE.name, YEAR_2027)).toBe(
      '© 2027 Jeff Lagarde. The code of this site is public to read.',
    );
  });
});
