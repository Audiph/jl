export const INTRO_CLASS_PREFIX = 'intro-';

const CLASS_SEPARATOR = ' ';

export const classesOf = (
  element: Element | null | undefined,
): ReadonlyArray<string> => Array.from(element?.classList ?? []);

export const isIntroClass = (name: string): boolean =>
  name.startsWith(INTRO_CLASS_PREFIX);

export const introClassesOf = (
  element: Element | null | undefined,
): ReadonlyArray<string> => classesOf(element).filter(isIntroClass);

export const classListOf = (classes: string): ReadonlyArray<string> =>
  classes.split(CLASS_SEPARATOR);
