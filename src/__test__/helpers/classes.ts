export const INTRO_CLASS_PREFIX = 'intro-';

const CLASS_SEPARATOR = ' ';
const TRANSITION_PREFIX = 'transition-';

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

export const childClassesOf = (
  element: Element | null | undefined,
): ReadonlyArray<ReadonlyArray<string>> =>
  Array.from(element?.children ?? [], (child) => classesOf(child));

export const classesOfAll = (
  element: Element | null | undefined,
  selector: string,
): ReadonlyArray<ReadonlyArray<string>> =>
  Array.from(element?.querySelectorAll(selector) ?? [], (part) =>
    classesOf(part),
  );

export const transitionClassesOf = (
  classes: ReadonlyArray<string>,
): ReadonlyArray<string> =>
  classes.filter((name) => name.startsWith(TRANSITION_PREFIX));
