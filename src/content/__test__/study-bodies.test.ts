import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { countWords, studyParts } from '../../copy';
import type { RavelMeasures } from '../measures';
import { STUDIES, StudySlug } from '../studies';
import {
  type Paragraphs,
  ravelResult,
  type StudyBody,
  STUDY_BODIES,
} from '../study-bodies';

const BODIES_FILE = join('src', 'content', 'study-bodies.ts');
const DIGIT = /\d/g;
const STYLESHEET = readFileSync(join('src', 'app', 'globals.css'), 'utf8');
const WORDS_SAFELIST = /@source inline\("intro-words-\{1\.\.(\d+)\}"\);/;
const STEP_SAFELIST = /@source inline\("intro-step-\{0\.\.(\d+)\}"\);/;
const MOST_TITLE_WORDS = 23;
const TITLE_OF_24_WORDS = Array.from(
  { length: MOST_TITLE_WORDS + 1 },
  (_word, index) => `word${index}`,
).join(' ');

type Accepts<Target, Candidate> = [Candidate] extends [Target] ? true : false;

interface BodyWithNoResult {
  readonly problem: Paragraphs;
  readonly built: Paragraphs;
}

interface BodyWithAnEmptyPart {
  readonly problem: readonly [];
  readonly built: Paragraphs;
  readonly result: Paragraphs;
}

interface BodyWithNoDecision {
  readonly problem: Paragraphs;
  readonly built: Paragraphs;
  readonly result: Paragraphs;
}

const BODY_WITH_NO_RESULT_ACCEPTED: Accepts<StudyBody, BodyWithNoResult> =
  false;
const BODY_WITH_AN_EMPTY_PART_ACCEPTED: Accepts<
  StudyBody,
  BodyWithAnEmptyPart
> = false;
const BODY_WITH_NO_DECISION_ACCEPTED: Accepts<StudyBody, BodyWithNoDecision> =
  true;

const OTHER_MEASURES: RavelMeasures = {
  tests: 12_345,
  lineCoveragePercent: 87.96,
  implementedSpecs: 7,
  countedOn: { year: 2027, month: 1, day: 2 },
};

const STUDY_WORDS: Readonly<
  Record<StudySlug, ReadonlyArray<ReadonlyArray<string>>>
> = {
  [StudySlug.Continue]: [
    [
      'The problem',
      '40+ fashion brands sell from one white-label storefront. Each brand has its own look, and a change made for one brand must not break the others.',
    ],
    [
      'What I built',
      'I’m a senior engineer at Continue, and I own the white-label storefront from end to end. That is the Next.js front end with a theme for each brand, and the Express and GraphQL back end behind it. I also helped build a newer product of the company, and I maintain it.',
    ],
    [
      'The decision',
      'Each order ships through one third-party shipping service. When that service is down, orders stop. I added a second shipping service to the back end as a fallback. Now an order still ships when the first service fails, and the fallback adds no running cost.',
    ],
    [
      'The result',
      'A failure of the shipping service no longer stops the orders of 40+ brands, and the platform pays nothing more for the fallback.',
    ],
  ],
  [StudySlug.MarysLandFarm]: [
    [
      'The problem',
      'The farm wanted visitors to book a visit online, and the staff to check each visitor in on arrival.',
    ],
    [
      'What I built',
      'I built the whole app at Tempo, from the database to the screens: the booking of a visit, and a QR ticket that the staff scan at check-in.',
    ],
    ['The result', 'The farm takes its bookings at it.maryslandfarm.com.'],
  ],
  [StudySlug.Ravel]: [
    [
      'The problem',
      'A music bot restarts with every deploy and every crash. If its queue lives only in memory, each restart stops the music in every server, and the members start again from nothing.',
    ],
    [
      'What I built',
      'One player message with buttons, which ravel edits in place, so the controls stay in one spot in the channel. The queue, the position in the track and the state of each player are saved in SQLite. When ravel starts, it joins each voice channel again and plays from the saved position.',
    ],
    [
      'The decision',
      'One server, with SQLite and no standby. The data is a few megabytes, and the load is under one request a second. A standby would double the cost and add failover code for a rare event, so ravel comes back by itself after a restart instead.',
    ],
    [
      'The result',
      '18 specs implemented, each with the checks that say it’s done, and 3,410 tests at 99% line coverage.',
    ],
  ],
};

const wordsOf = (body: StudyBody): ReadonlyArray<ReadonlyArray<string>> =>
  studyParts(body).map((part) => [part.heading, ...part.paragraphs]);

const emptyParagraphs = (
  bodies: Readonly<Record<StudySlug, StudyBody>>,
): ReadonlyArray<string> =>
  Object.values(StudySlug).flatMap((slug) =>
    studyParts(bodies[slug])
      .filter((part) =>
        part.paragraphs.some((paragraph) => paragraph.trim() === ''),
      )
      .map((part) => `${slug} ${part.heading}`),
  );

const digitsOf = (text: string): ReadonlyArray<string> =>
  text.match(DIGIT) ?? [];

describe('the parts of each study, with the words of the spec (R-05)', () => {
  it.each(Object.values(StudySlug))(
    '%s has its headings in sequence, each with its paragraphs',
    (slug) => {
      expect(wordsOf(STUDY_BODIES[slug])).toEqual(STUDY_WORDS[slug]);
    },
  );

  it('Mary’s Land Farm has three parts, with no decision (D9)', () => {
    expect(STUDY_BODIES[StudySlug.MarysLandFarm].decision).toBeUndefined();
    expect(studyParts(STUDY_BODIES[StudySlug.MarysLandFarm])).toHaveLength(3);
  });
});

describe('the result of ravel comes from its measures (I-03)', () => {
  it('with other measures, it gives their numbers, with the coverage rounded down', () => {
    expect(ravelResult(OTHER_MEASURES)).toBe(
      '7 specs implemented, each with the checks that say it’s done, and 12,345 tests at 87% line coverage.',
    );
  });
});

describe('each part that a study has holds a paragraph that is not empty (I-02)', () => {
  it('the type refuses a body with no result and a part with no paragraph, and accepts one with no decision', () => {
    expect([
      BODY_WITH_NO_RESULT_ACCEPTED,
      BODY_WITH_AN_EMPTY_PART_ACCEPTED,
      BODY_WITH_NO_DECISION_ACCEPTED,
    ]).toEqual([false, false, true]);
  });

  it('no paragraph of the three bodies is empty', () => {
    expect(emptyParagraphs(STUDY_BODIES)).toEqual([]);
  });

  it('a copy with an empty paragraph fails the check', () => {
    expect(
      emptyParagraphs({
        ...STUDY_BODIES,
        [StudySlug.MarysLandFarm]: {
          ...STUDY_BODIES[StudySlug.MarysLandFarm],
          result: [' '],
        },
      }),
    ).toEqual([`${StudySlug.MarysLandFarm} The result`]);
  });
});

describe('a number in a study body comes from measures.ts (I-03)', () => {
  it('study-bodies.ts holds no digit', () => {
    expect(digitsOf(readFileSync(BODIES_FILE, 'utf8'))).toEqual([]);
  });

  it('a copy of the file that holds 40 fails the check', () => {
    expect(
      digitsOf(
        readFileSync(BODIES_FILE, 'utf8').replace(
          '${brandLabel} fashion brands',
          '40 fashion brands',
        ),
      ),
    ).toEqual(['4', '0']);
  });
});

const mostWordsOf = (css: string): number =>
  Math.min(
    Number(WORDS_SAFELIST.exec(css)?.[1] ?? 0),
    Number(STEP_SAFELIST.exec(css)?.[1] ?? -1) + 1,
  );

const titlesTooLong = (
  titles: ReadonlyArray<string>,
  css: string,
): ReadonlyArray<string> =>
  titles.filter((title) => countWords(title) > mostWordsOf(css));

describe('each study title has a step class and a line class (I-06)', () => {
  it('the safelists cover 23 words: intro-words-1 to 23, and intro-step-0 to 23', () => {
    expect(mostWordsOf(STYLESHEET)).toBe(MOST_TITLE_WORDS);
  });

  it('each title of STUDIES has 23 words at most', () => {
    expect(
      titlesTooLong(
        STUDIES.map((study) => study.title),
        STYLESHEET,
      ),
    ).toEqual([]);
  });

  it('a title of 24 words fails the check', () => {
    expect(titlesTooLong([TITLE_OF_24_WORDS], STYLESHEET)).toEqual([
      TITLE_OF_24_WORDS,
    ]);
  });
});
