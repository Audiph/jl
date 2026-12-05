export const SMOOTHER_ENABLED = true;

export enum MediaQuery {
  Smoother = '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)',
  ReducedMotion = '(prefers-reduced-motion: reduce)',
}

export const SMOOTH_SECONDS = 0.6;

export const ENTRANCE_START = 'clamp(top 85%)';

export const WORD_START_PERCENT = 107;
export const WORD_SECONDS = 0.6;
export const WORD_STEP_SECONDS = 0.045;

export const GROUP_START_SECONDS = 0.15;
export const GROUP_SECONDS = 0.6;
export const GROUP_RISE_PX = 8;

export const SECTION_LINE_START_FRACTION = 0.8;

export const REDUCED_SECONDS = 0.3;

export const CAPTURE_SECONDS = 0.8;
export const ENTRY_WORD_START_SECONDS = 0.15;
export const META_START_SECONDS = 0.3;
export const META_SECONDS = 0.5;
export const META_RISE_PX = 6;
export const LINE_START_SECONDS = 0.64;
export const LINE_SECONDS = 0.5;

export enum ClipPath {
  HiddenFromBottom = 'inset(0 0 100% 0)',
  HiddenFromEnd = 'inset(0 100% 0 0)',
  Shown = 'inset(0)',
}

export enum EntranceForm {
  Section = 'section',
  WorkEntry = 'work-entry',
}

export enum EntranceElement {
  Section = 'section',
  ListItem = 'li',
}

export const ENTRANCE_ATTRIBUTE = 'data-entrance';
export const COUNT_ATTRIBUTE = 'data-count';

export enum CurveName {
  Out = 'ease-out',
  OutExpo = 'ease-out-expo',
  Standard = 'ease-standard',
}

export enum SmootherElementId {
  Wrapper = 'smooth-wrapper',
  Content = 'smooth-content',
}

export enum MotionClass {
  Word = 'motion-word',
  Group = 'motion-group',
  Frame = 'motion-frame',
  Meta = 'motion-meta',
  Line = 'motion-line',
  Count = 'motion-count',
}

export enum IntroClass {
  Play = 'intro-play',
  Word = 'intro-word',
  Step = 'intro-step',
  Actions = 'intro-actions',
  Line = 'intro-line',
  Capture = 'intro-capture',
  Words = 'intro-words',
}

export const INTRO_STEP_PREFIX = `${IntroClass.Step}-`;

export const introStepClass = (position: number): string =>
  `${INTRO_STEP_PREFIX}${position}`;

export const introPlayClass = (plays: boolean): string =>
  plays ? ` ${IntroClass.Play}` : '';

export const introWordsClass = (count: number): string =>
  `${IntroClass.Words}-${count}`;

export enum HoverLineClass {
  Phrase = 'hover-phrase',
  Line = 'hover-line',
}
