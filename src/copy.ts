import type { Profile } from './content/profile';
import type { Region } from './content/roles';

export enum LinkLabel {
  Home = 'Jeff Lagarde',
  HomeShort = 'JL',
  Work = 'Work',
  Resume = 'Résumé',
  WriteToMe = 'Write to me',
  ReadResume = 'Read the résumé',
  GoHome = 'Go to the home page',
  SkipToContent = 'Skip to content',
}

export enum HeroText {
  Headline = 'I build web products from the database schema to the last hover state.',
  HoverPhrase = 'hover state',
  HoverValue = '200ms · ease-out',
}

export enum NumberWord {
  One = 'One',
  Two = 'Two',
  Three = 'Three',
  Four = 'Four',
  Five = 'Five',
  Six = 'Six',
  Seven = 'Seven',
  Eight = 'Eight',
  Nine = 'Nine',
  Ten = 'Ten',
}

const NUMBER_WORDS: ReadonlyArray<NumberWord> = Object.values(NumberWord);

const BRITISH_ENGLISH = 'en-GB';

const LIST_WITH_AND = new Intl.ListFormat(BRITISH_ENGLISH, {
  type: 'conjunction',
});

export const yearsLabel = (years: number): string =>
  NUMBER_WORDS[years - 1] ?? String(years);

export const listWithAnd = (items: ReadonlyArray<string>): string =>
  LIST_WITH_AND.format(items);

export const heroBody = (
  profile: Profile,
  years: number,
  regions: ReadonlyArray<Region>,
): string =>
  `I’m ${profile.name}, a full stack engineer. ${yearsLabel(years)} years of production TypeScript for remote teams in ${listWithAnd(regions)}. I work from ${profile.country}, ${profile.timeZone}.`;

export enum WorkText {
  Heading = 'Work',
  Body = 'Three projects I can talk about in public. Most client work stays under contract, and the rest is in the résumé.',
}

export enum NotFoundText {
  Title = 'Page not found',
  Body = 'This address has no page.',
}

export enum FooterText {
  Line = '© 2026 Jeff Lagarde. The code of this site is public to read.',
}

const WORD_BREAK = /\s+/;

export const splitWords = (text: string): ReadonlyArray<string> =>
  text
    .trim()
    .split(WORD_BREAK)
    .filter((word) => word !== '');

export const countWords = (text: string): number => splitWords(text).length;

export const wordCountLabel = (count: number): string => `${count} words`;

export enum Glyph {
  ExternalLink = '↗',
}
