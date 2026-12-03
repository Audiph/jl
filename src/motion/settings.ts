export const SMOOTHER_ENABLED = true;

export enum MediaQuery {
  Smoother = '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)',
  ReducedMotion = '(prefers-reduced-motion: reduce)',
}

export const SMOOTH_SECONDS = 0.6;

export const ENTRANCE_START = 'clamp(top 85%)';

export const WORD_START_PERCENT = 105;
export const WORD_SECONDS = 0.6;
export const WORD_STEP_SECONDS = 0.045;

export const GROUP_START_SECONDS = 0.15;
export const GROUP_SECONDS = 0.6;
export const GROUP_RISE_PX = 8;

export const REDUCED_SECONDS = 0.3;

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
}

export enum IntroClass {
  Play = 'intro-play',
  Word = 'intro-word',
  Step = 'intro-step',
  Body = 'intro-body',
  Actions = 'intro-actions',
  Line = 'intro-line',
}

export const introStepClass = (position: number): string =>
  `${IntroClass.Step}-${position}`;

export enum HoverLineClass {
  Phrase = 'hover-phrase',
  Line = 'hover-line',
}
