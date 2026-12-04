import { describe, expect, it } from 'vitest';
import { PROFILE } from '../content/profile';
import { HERO_BODY } from './helpers/hero';
import { Country, Region } from '../content/roles';
import {
  countWords,
  FooterText,
  heroBody,
  HeroText,
  LinkLabel,
  listWithAnd,
  splitWords,
  wordCountLabel,
  yearsLabel,
} from '../copy';

const HEADLINE_WORDS = 13;
const THREE = 3;
const COUNTS_SHOWN_AS_WORDS = 10;
const FIVE_YEARS = 5;
const TWELVE_YEARS = 12;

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
  it('is the sentence of main for five years and the four regions', () => {
    expect(
      heroBody(PROFILE, FIVE_YEARS, [
        Region.UnitedKingdom,
        Region.UnitedStates,
        Region.Australia,
        Region.Europe,
      ]),
    ).toBe(HERO_BODY);
  });

  it('takes the years, the regions and the country from its arguments', () => {
    expect(
      heroBody({ ...PROFILE, country: Country.Australia }, TWELVE_YEARS, [
        Region.Europe,
        Region.Philippines,
      ]),
    ).toBe(
      'I’m Jeff Lagarde, a full stack engineer. 12 years of production TypeScript for remote teams in Europe and the Philippines. I work from Australia, UTC+8.',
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
  [
    { member: 'LinkLabel.Home', holdsName: LinkLabel.Home === name },
    { member: 'FooterText.Line', holdsName: FooterText.Line.includes(name) },
  ]
    .filter((entry) => !entry.holdsName)
    .map((entry) => entry.member);

describe('the name in copy.ts (I-05)', () => {
  it('LinkLabel.Home is the name of the profile, and FooterText.Line holds it', () => {
    expect(membersWithoutTheName(PROFILE.name)).toEqual([]);
  });

  it('a profile with a different name fails', () => {
    expect(membersWithoutTheName('Marc Lagarde')).toEqual([
      'LinkLabel.Home',
      'FooterText.Line',
    ]);
  });
});
