import { PERCENT_SCALE } from '../numbers';

export enum IntroClass {
  Play = 'intro-play',
  Line = 'intro-line',
}

export const introPlayClass = (plays: boolean): string =>
  plays ? ` ${IntroClass.Play}` : '';

export enum HoverLineClass {
  Phrase = 'hover-phrase',
  Line = 'hover-line',
}

export enum LineClass {
  Rule = 'line-rule',
  Pending = 'line-pending',
  Play = 'line-play',
}

export const LINE_VIEW_INSET_PERCENT = 10;

export const LINE_VIEW_MARGIN = `0px 0px -${LINE_VIEW_INSET_PERCENT}% 0px`;

export const LINE_VIEW_INSET = LINE_VIEW_INSET_PERCENT / PERCENT_SCALE;

export const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
