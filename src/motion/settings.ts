export enum IntroClass {
  Play = 'intro-play',
  Line = 'intro-line',
  Words = 'intro-words',
}

export const introPlayClass = (plays: boolean): string =>
  plays ? ` ${IntroClass.Play}` : '';

export const introWordsClass = (count: number): string =>
  `${IntroClass.Words}-${count}`;

export enum HoverLineClass {
  Phrase = 'hover-phrase',
  Line = 'hover-line',
}
