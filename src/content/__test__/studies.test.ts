import { describe, expect, it } from 'vitest';
import { monthText } from '../../__test__/helpers/months';
import { repeatedTechnologies } from '../../__test__/helpers/stacks';
import { insecureOrMalformed } from '../../__test__/helpers/urls';
import { Company, CONTINUE_ROLE, TEMPO_ROLE } from '../roles';
import {
  nextStudy,
  type Study,
  STUDIES,
  StudyKind,
  StudySlug,
  studyHost,
  StudyUrl,
} from '../studies';
import { Technology } from '../technologies';

const MARYS_LAND_FARM_INDEX = 1;
const RAVEL_INDEX = 2;
const KEBAB_CASE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const SLUG_SEQUENCE = ['continue', 'marys-land-farm', 'ravel'];

enum SlugProblem {
  NotKebabCase = 'is not in kebab case',
  Repeated = 'is used by more than one study',
  OutOfSequence = 'the slugs are not continue, marys-land-farm, ravel',
}

interface StudyRow {
  readonly slug: string;
  readonly title: string;
  readonly client: string;
  readonly builtIn?: string;
  readonly first: string;
  readonly stack: string;
  readonly link?: string;
}

const STUDY_TABLE: ReadonlyArray<StudyRow> = [
  {
    slug: 'continue',
    title: 'One storefront codebase, 40+ fashion brands',
    client: 'Continue',
    builtIn: 'Continue Technologies',
    first: '2024-10',
    stack:
      'TypeScript, Next.js, React, SWR, MUI, Express, GraphQL, MongoDB, AWS, Docker, Kubernetes',
    link: 'https://resurgence.thrudark.com/',
  },
  {
    slug: 'marys-land-farm',
    title: 'Farm visits, booked and checked in by QR code',
    client: 'Mary’s Land Farm',
    builtIn: 'Tempo',
    first: '2026-04',
    stack: 'React, Supabase',
    link: 'https://it.maryslandfarm.com/',
  },
  {
    slug: 'ravel',
    title: 'A Discord music bot that keeps its queue through a restart',
    client: 'ravel',
    first: '2026-11',
    stack:
      'TypeScript, Node.js, discord.js, FFmpeg, yt-dlp, SQLite, Prisma, Fastify, Vitest',
  },
];

const rowOf = (study: Study): StudyRow => ({
  slug: study.slug,
  title: study.title,
  client: study.client,
  ...(study.role === undefined ? {} : { builtIn: study.role.company }),
  first: monthText(study.start),
  stack: study.stack.join(', '),
  ...(study.url === undefined ? {} : { link: study.url }),
});

const slugProblems = (slugs: ReadonlyArray<string>): ReadonlyArray<string> =>
  slugs
    .filter((slug) => !KEBAB_CASE.test(slug))
    .map((slug) => `${slug} ${SlugProblem.NotKebabCase}`)
    .concat(
      slugs
        .filter((slug, index) => slugs.indexOf(slug) !== index)
        .map((slug) => `${slug} ${SlugProblem.Repeated}`),
    )
    .concat(
      slugs.join() === SLUG_SEQUENCE.join() ? [] : [SlugProblem.OutOfSequence],
    );

const slugs: ReadonlyArray<string> = STUDIES.map((study) => study.slug);

describe('the three studies (R-06)', () => {
  it('are the rows of the table "The studies", with their values, in that sequence', () => {
    expect(STUDIES.map(rowOf)).toEqual(STUDY_TABLE);
  });

  it('give the Continue study the brand label in its title, 40+', () => {
    expect(STUDIES[0]?.title).toContain('40+');
  });

  it('take the first month of the two client studies from their roles', () => {
    expect(
      STUDIES.filter((study) => study.role !== undefined).map((study) => [
        study.role?.company,
        study.start === study.role?.start,
      ]),
    ).toEqual([
      [Company.Continue, true],
      [Company.Tempo, true],
    ]);
  });

  it('give the ravel study no link (studies, the Continue store)', () => {
    expect(
      STUDIES.filter((study) => study.url === undefined).map(
        (study) => study.slug,
      ),
    ).toEqual([StudySlug.Ravel]);
  });

  it('give the Continue study the store of its capture, and Mary’s Land Farm the React and Supabase of the live site (studies D10)', () => {
    expect(STUDIES[0]?.url).toBe(StudyUrl.Continue);
    expect(STUDIES[MARYS_LAND_FARM_INDEX]?.stack).toEqual([
      Technology.React,
      Technology.Supabase,
    ]);
  });
});

describe('the stack of each study (resume R-13, I-04)', () => {
  it('is the stack of the Continue role for the Continue study (resume D7)', () => {
    expect(STUDIES[0]?.stack).toBe(CONTINUE_ROLE.stack);
  });

  it('has no technology two times', () => {
    expect(
      STUDIES.flatMap((study) => repeatedTechnologies(study.stack)),
    ).toEqual([]);
  });

  it('a copy of a stack with a technology two times fails', () => {
    expect(
      repeatedTechnologies([
        ...(STUDIES[RAVEL_INDEX]?.stack ?? []),
        Technology.Sqlite,
      ]),
    ).toEqual([Technology.Sqlite]);
  });
});

describe('the relation of each study (work I-05)', () => {
  it('is the product of the employer for Continue, a client of the employer for Mary’s Land Farm, and Jeff’s own product for ravel', () => {
    expect(STUDIES.map((study) => [study.slug, study.kind])).toEqual([
      [StudySlug.Continue, StudyKind.EmployerProduct],
      [StudySlug.MarysLandFarm, StudyKind.EmployerClient],
      [StudySlug.Ravel, StudyKind.OwnProduct],
    ]);
  });

  it('gives a role to each study of the employer, and none to Jeff’s own product', () => {
    expect(STUDIES.map((study) => study.role)).toEqual([
      CONTINUE_ROLE,
      TEMPO_ROLE,
      undefined,
    ]);
  });
});

describe('the slugs of the studies (I-04)', () => {
  it('are unique, in kebab case, and in the sequence continue, marys-land-farm, ravel', () => {
    expect(slugProblems(slugs)).toEqual([]);
  });

  it('a copy with a slug in capitals fails', () => {
    expect(
      slugProblems(slugs.with(MARYS_LAND_FARM_INDEX, 'Marys-Land-Farm')),
    ).toEqual([
      `Marys-Land-Farm ${SlugProblem.NotKebabCase}`,
      SlugProblem.OutOfSequence,
    ]);
  });

  it('a copy with two equal slugs fails', () => {
    expect(slugProblems(slugs.with(RAVEL_INDEX, StudySlug.Continue))).toEqual([
      `${StudySlug.Continue} ${SlugProblem.Repeated}`,
      SlugProblem.OutOfSequence,
    ]);
  });

  it('a copy with ravel first fails', () => {
    expect(slugProblems(slugs.toReversed())).toEqual([
      SlugProblem.OutOfSequence,
    ]);
  });
});

describe('the URLs of the studies (I-06)', () => {
  it('each starts with https:// and is a URL', () => {
    expect(insecureOrMalformed(Object.values(StudyUrl))).toEqual([]);
  });

  it.each([['http://it.maryslandfarm.com/'], ['https://exa mple.com']])(
    'a copy with %s fails',
    (url) => {
      expect(insecureOrMalformed([...Object.values(StudyUrl), url])).toEqual([
        url,
      ]);
    },
  );
});

describe('the next study (studies R-06, D2)', () => {
  it('follows the sequence of STUDIES, and goes from the last to the first', () => {
    expect(
      STUDIES.map((study) => [study.slug, nextStudy(STUDIES, study).slug]),
    ).toEqual([
      [StudySlug.Continue, StudySlug.MarysLandFarm],
      [StudySlug.MarysLandFarm, StudySlug.Ravel],
      [StudySlug.Ravel, StudySlug.Continue],
    ]);
  });

  it('follows another sequence, so it reads the list it is given', () => {
    const reversed = STUDIES.toReversed();
    expect(reversed.map((study) => nextStudy(reversed, study).slug)).toEqual([
      StudySlug.MarysLandFarm,
      StudySlug.Continue,
      StudySlug.Ravel,
    ]);
  });

  it('gives the study itself when it is the only one', () => {
    const [first] = STUDIES;
    expect(first && nextStudy([first], first)).toBe(first);
  });
});

describe('the host of a study URL', () => {
  it('is the host name without the scheme and the path', () => {
    expect(studyHost(StudyUrl.MarysLandFarm)).toBe('it.maryslandfarm.com');
    expect(studyHost(StudyUrl.Continue)).toBe('resurgence.thrudark.com');
  });
});
