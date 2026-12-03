import { INTRO_STEP_PREFIX, IntroClass } from '../../motion/settings';

const stepOf = (element: Element): number =>
  Number(
    Array.from(element.classList)
      .find((name) => name.startsWith(INTRO_STEP_PREFIX))
      ?.slice(INTRO_STEP_PREFIX.length),
  );

export const wordsByStep = (
  root: Element | null | undefined,
): ReadonlyArray<string> => {
  const elements = Array.from(
    root?.getElementsByClassName(IntroClass.Word) ?? [],
  );
  return [...new Set(elements.map(stepOf))].map((step) =>
    elements
      .filter((element) => stepOf(element) === step)
      .map((element) => element.textContent)
      .join(''),
  );
};
