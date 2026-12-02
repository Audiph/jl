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
  Body = 'I’m Jeff Lagarde, a full stack engineer. Five years of production TypeScript for remote teams in the UK, the US, Australia and Europe. I work from the Philippines, UTC+8.',
}

export enum NotFoundText {
  Title = 'Page not found',
  Body = 'This address has no page.',
}

export enum FooterText {
  Line = '© 2026 Jeff Lagarde. The code of this site is public to read.',
}

const WORD_BREAK = /\s+/;

export const countWords = (text: string): number =>
  text
    .trim()
    .split(WORD_BREAK)
    .filter((word) => word !== '').length;

export const wordCountLabel = (count: number): string => `${count} words`;

export enum Glyph {
  ExternalLink = '↗',
}
