export const classesOf = (
  element: Element | null | undefined,
): ReadonlyArray<string> => Array.from(element?.classList ?? []);
