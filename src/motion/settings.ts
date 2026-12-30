export enum IntroClass {
  Play = 'intro-play',
  Line = 'intro-line',
}

export const introPlayClass = (plays: boolean): string =>
  plays ? ` ${IntroClass.Play}` : '';

export enum LineClass {
  Rule = 'line-rule',
}
