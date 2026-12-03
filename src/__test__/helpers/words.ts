import { IntroClass } from '../../motion/settings';

const STEP_PREFIX = `${IntroClass.Step}-`;

const stepOf = (element: Element): number =>
  Number(
    Array.from(element.classList)
      .find((name) => name.startsWith(STEP_PREFIX))
      ?.slice(STEP_PREFIX.length),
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
