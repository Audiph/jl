import type { Technology } from '../../content/technologies';

export const STACK_SEPARATOR = ', ';

export const repeatedTechnologies = (
  stack: ReadonlyArray<Technology>,
): ReadonlyArray<Technology> =>
  stack.filter((technology, index) => stack.indexOf(technology) !== index);
