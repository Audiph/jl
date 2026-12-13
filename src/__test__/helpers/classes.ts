import { IntroClass } from '../../motion/settings';

export const classesOf = (
  element: Element | null | undefined,
): ReadonlyArray<string> => Array.from(element?.classList ?? []);

export const isIntroClass = (name: string): boolean =>
  Object.values(IntroClass).some((introClass) => name.startsWith(introClass));

export const introClassesOf = (
  element: Element | null | undefined,
): ReadonlyArray<string> => classesOf(element).filter(isIntroClass);
