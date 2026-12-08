import { type RefObject, useEffect, useRef } from 'react';
import { formatCount } from '../format';
import type { Timeline } from './load';
import { type MotionModules, useMotion } from './motion-context';
import { isBelowScreen } from './scroll-targets';
import {
  CAPTURE_SECONDS,
  ClipPath,
  COUNT_ATTRIBUTE,
  ENTRANCE_ATTRIBUTE,
  ENTRANCE_START,
  EntranceForm,
  ENTRY_WORD_START_SECONDS,
  GROUP_RISE_PX,
  GROUP_SECONDS,
  GROUP_START_SECONDS,
  LINE_SECONDS,
  LINE_START_SECONDS,
  MediaQuery,
  META_RISE_PX,
  META_SECONDS,
  META_START_SECONDS,
  MotionClass,
  REDUCED_SECONDS,
  SECTION_LINE_START_FRACTION,
  WORD_SECONDS,
  WORD_START_PERCENT,
  WORD_STEP_SECONDS,
} from './settings';

const HIDDEN = 0;
const SHOWN = 1;
const AT_REST = 0;
const TIMELINE_START = 0;
const COUNT_START = 0;

interface FormMotion {
  readonly hide: () => void;
  readonly play: (reduced: boolean) => void;
  readonly restore: () => void;
}

type FormBuilder = (
  motion: MotionModules,
  container: HTMLElement,
) => FormMotion;

const ownerOf = (element: Element | null): Element | null =>
  element === null || element.hasAttribute(ENTRANCE_ATTRIBUTE)
    ? element
    : ownerOf(element.parentElement);

const partsOf = (
  container: HTMLElement,
  part: MotionClass,
): ReadonlyArray<HTMLElement> =>
  Array.from(container.querySelectorAll<HTMLElement>(`.${part}`)).filter(
    (element) => ownerOf(element) === container,
  );

const endCountOf = (element: HTMLElement): number =>
  Number(element.getAttribute(COUNT_ATTRIBUTE));

const showEndCounts = (counts: ReadonlyArray<HTMLElement>): void =>
  counts.forEach((count) => {
    count.textContent = formatCount(endCountOf(count));
  });

const widthsOf = (counts: ReadonlyArray<HTMLElement>): ReadonlyArray<number> =>
  counts.map((count) => count.getBoundingClientRect().width);

const hideCounts = (
  motion: MotionModules,
  counts: ReadonlyArray<HTMLElement>,
  widths: ReadonlyArray<number>,
): void =>
  counts.forEach((count, index) => {
    motion.gsap.set(count, { minWidth: widths[index] });
    count.textContent = formatCount(COUNT_START);
  });

const addCounts = (
  timeline: Timeline,
  counts: ReadonlyArray<HTMLElement>,
  start: number,
): void =>
  counts.forEach((count) => {
    const progress = { value: COUNT_START };
    timeline.to(
      progress,
      {
        value: endCountOf(count),
        duration: LINE_SECONDS,
        onUpdate: () => {
          count.textContent = formatCount(Math.round(progress.value));
        },
      },
      start,
    );
  });

export const sectionLineStart = (wordCount: number): number =>
  SECTION_LINE_START_FRACTION *
  (WORD_SECONDS + Math.max(wordCount - 1, 0) * WORD_STEP_SECONDS);

const sectionForm = (
  motion: MotionModules,
  container: HTMLElement,
): FormMotion => {
  const words = partsOf(container, MotionClass.Word);
  const group = partsOf(container, MotionClass.Group);
  const line = partsOf(container, MotionClass.Line);
  const counts = partsOf(container, MotionClass.Count);
  const hasLine = line.length > 0;
  return {
    hide: () => {
      const widths = widthsOf(counts);
      motion.gsap.set(words, { yPercent: WORD_START_PERCENT });
      motion.gsap.set(group, { opacity: HIDDEN, y: GROUP_RISE_PX });
      if (!hasLine) return;
      motion.gsap.set(line, { clipPath: ClipPath.HiddenFromEnd });
      hideCounts(motion, counts, widths);
    },
    play: (reduced) => {
      const timeline = motion.gsap.timeline({
        defaults: { ease: motion.ease.outExpo },
      });
      if (reduced) {
        showEndCounts(counts);
        timeline
          .set(words, { yPercent: AT_REST, opacity: HIDDEN })
          .set(group, { y: AT_REST });
        if (hasLine)
          timeline.set(line, { clipPath: ClipPath.Shown, opacity: HIDDEN });
        timeline.to(
          [...words, ...group, ...line],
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
      if (!hasLine) return;
      const lineStart = sectionLineStart(words.length);
      timeline.to(
        line,
        { clipPath: ClipPath.Shown, duration: LINE_SECONDS },
        lineStart,
      );
      addCounts(timeline, counts, lineStart);
    },
    restore: () => showEndCounts(counts),
  };
};

const workEntryForm = (
  motion: MotionModules,
  container: HTMLElement,
): FormMotion => {
  const frame = partsOf(container, MotionClass.Frame);
  const words = partsOf(container, MotionClass.Word);
  const meta = partsOf(container, MotionClass.Meta);
  const line = partsOf(container, MotionClass.Line);
  const counts = partsOf(container, MotionClass.Count);
  return {
    hide: () => {
      const widths = widthsOf(counts);
      motion.gsap.set(frame, { clipPath: ClipPath.HiddenFromBottom });
      motion.gsap.set(words, { yPercent: WORD_START_PERCENT });
      motion.gsap.set(meta, { opacity: HIDDEN, y: META_RISE_PX });
      motion.gsap.set(line, { clipPath: ClipPath.HiddenFromEnd });
      hideCounts(motion, counts, widths);
    },
    play: (reduced) => {
      const timeline = motion.gsap.timeline({
        defaults: { ease: motion.ease.outExpo },
      });
      if (reduced) {
        showEndCounts(counts);
        timeline
          .set(frame, { clipPath: ClipPath.Shown, opacity: HIDDEN })
          .set(words, { yPercent: AT_REST, opacity: HIDDEN })
          .set(meta, { y: AT_REST })
          .set(line, { clipPath: ClipPath.Shown, opacity: HIDDEN })
          .to(
            [...frame, ...words, ...meta, ...line],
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
          frame,
          { clipPath: ClipPath.Shown, duration: CAPTURE_SECONDS },
          TIMELINE_START,
        )
        .to(
          words,
          {
            yPercent: AT_REST,
            duration: WORD_SECONDS,
            stagger: WORD_STEP_SECONDS,
          },
          ENTRY_WORD_START_SECONDS,
        )
        .to(
          meta,
          { opacity: SHOWN, y: AT_REST, duration: META_SECONDS },
          META_START_SECONDS,
        )
        .to(
          line,
          { clipPath: ClipPath.Shown, duration: LINE_SECONDS },
          LINE_START_SECONDS,
        );
      addCounts(timeline, counts, LINE_START_SECONDS);
    },
    restore: () => showEndCounts(counts),
  };
};

const FORMS: Readonly<Record<EntranceForm, FormBuilder>> = {
  [EntranceForm.Section]: sectionForm,
  [EntranceForm.WorkEntry]: workEntryForm,
};

export const useEntrance = (
  ref: RefObject<HTMLElement | null>,
  form: EntranceForm,
): void => {
  const motion = useMotion();
  const played = useRef(false);

  useEffect(() => {
    const container = ref.current;
    if (motion === null || container === null || played.current) return;
    const lifetime = new AbortController();
    const frame = requestAnimationFrame(() => {
      const { top } = container.getBoundingClientRect();
      if (!isBelowScreen(top, window.innerHeight)) return;
      const entrance = FORMS[form](motion, container);
      const context = motion.gsap.context(() => {
        entrance.hide();
        motion.ScrollTrigger.create({
          trigger: container,
          start: ENTRANCE_START,
          once: true,
          onEnter: () => {
            played.current = true;
            entrance.play(window.matchMedia(MediaQuery.ReducedMotion).matches);
          },
        });
      }, container);
      const show = () => {
        context.revert();
        entrance.restore();
      };
      window.addEventListener(
        'beforeprint',
        () => {
          played.current = true;
          show();
        },
        { signal: lifetime.signal },
      );
      lifetime.signal.addEventListener('abort', show);
    });
    return () => {
      cancelAnimationFrame(frame);
      lifetime.abort();
    };
  }, [motion, ref, form]);
};
