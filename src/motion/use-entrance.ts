import { type RefObject, useEffect, useRef } from 'react';
import { type MotionModules, useMotion } from './motion-context';
import { isBelowScreen } from './scroll-targets';
import {
  ENTRANCE_START,
  GROUP_RISE_PX,
  GROUP_SECONDS,
  GROUP_START_SECONDS,
  MediaQuery,
  MotionClass,
  REDUCED_SECONDS,
  WORD_SECONDS,
  WORD_START_PERCENT,
  WORD_STEP_SECONDS,
} from './settings';

const HIDDEN = 0;
const SHOWN = 1;
const AT_REST = 0;
const TIMELINE_START = 0;

const partsOf = (
  section: HTMLElement,
  part: MotionClass,
): ReadonlyArray<HTMLElement> =>
  Array.from(section.querySelectorAll<HTMLElement>(`.${part}`));

interface EntranceParts {
  readonly words: ReadonlyArray<HTMLElement>;
  readonly group: ReadonlyArray<HTMLElement>;
}

const playEntrance = (
  motion: MotionModules,
  { words, group }: EntranceParts,
  reduced: boolean,
): void => {
  const timeline = motion.gsap.timeline({
    defaults: { ease: motion.ease.outExpo },
  });
  if (reduced) {
    timeline
      .set(words, { yPercent: AT_REST, opacity: HIDDEN })
      .set(group, { y: AT_REST })
      .to(
        [...words, ...group],
        {
          opacity: SHOWN,
          duration: REDUCED_SECONDS,
          ease: motion.ease.standard,
        },
        TIMELINE_START,
      );
    return;
  }
  timeline
    .to(
      words,
      {
        yPercent: AT_REST,
        duration: WORD_SECONDS,
        stagger: WORD_STEP_SECONDS,
      },
      TIMELINE_START,
    )
    .to(
      group,
      { opacity: SHOWN, y: AT_REST, duration: GROUP_SECONDS },
      GROUP_START_SECONDS,
    );
};

export const useEntrance = (ref: RefObject<HTMLElement | null>): void => {
  const motion = useMotion();
  const played = useRef(false);

  useEffect(() => {
    const section = ref.current;
    if (motion === null || section === null || played.current) return;
    const { top } = section.getBoundingClientRect();
    if (!isBelowScreen(top, window.innerHeight)) return;
    const context = motion.gsap.context(() => {
      const parts = {
        words: partsOf(section, MotionClass.Word),
        group: partsOf(section, MotionClass.Group),
      };
      motion.gsap.set(parts.words, { yPercent: WORD_START_PERCENT });
      motion.gsap.set(parts.group, { opacity: HIDDEN, y: GROUP_RISE_PX });
      motion.ScrollTrigger.create({
        trigger: section,
        start: ENTRANCE_START,
        once: true,
        onEnter: () => {
          played.current = true;
          playEntrance(
            motion,
            parts,
            window.matchMedia(MediaQuery.ReducedMotion).matches,
          );
        },
      });
    }, section);
    return () => context.revert();
  }, [motion, ref]);
};
