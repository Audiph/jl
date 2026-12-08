import { render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DimensionLine } from '../../components/dimension-line';
import { Entrance } from '../../components/entrance';
import { SectionHeading } from '../../components/section-heading';
import type { LineCount } from '../../copy';
import { formatCount } from '../../format';
import { type MotionModules, MotionContext } from '../motion-context';
import {
  ClipPath,
  ENTRANCE_START,
  EntranceElement,
  EntranceForm,
  GROUP_RISE_PX,
  GROUP_SECONDS,
  GROUP_START_SECONDS,
  LINE_SECONDS,
  MediaQuery,
  MotionClass,
  REDUCED_SECONDS,
  SECTION_LINE_START_FRACTION,
  WORD_SECONDS,
  WORD_START_PERCENT,
  WORD_STEP_SECONDS,
} from '../settings';
import { sectionLineStart } from '../use-entrance';
import {
  asModules,
  contextsOf,
  countCallOf,
  documentParts,
  EASE_OUT_EXPO,
  EASE_STANDARD,
  type EntranceTestState,
  fakeCore,
  placeAt,
  timelinesOf,
  triggerOf,
  VIEWPORT_HEIGHT,
} from './helpers/fake-gsap';
import { runFramesAtOnce } from './helpers/frames';
import { fakeMediaQueries } from './helpers/media-queries';

const NUMBER_WIDTH = 9;
const ROLE_COUNT: LineCount = { count: 8, after: ' roles' };
const PART_WAY = 4.4;
const ONE_WORD_LINE_START = 0.48;
const THREE_WORD_LINE_START = 0.552;
const PRECISION = 10;

interface SectionProps {
  readonly motion: MotionModules | null;
}

const SectionWithLine = ({ motion }: SectionProps) => (
  <MotionContext value={motion}>
    <Entrance form={EntranceForm.Section} element={EntranceElement.Section}>
      <SectionHeading>Experience</SectionHeading>
      <div className={MotionClass.Line}>
        <DimensionLine value={ROLE_COUNT} />
      </div>
      <div className={MotionClass.Group}>
        <ol>
          <li>A role</li>
        </ol>
      </div>
    </Entrance>
  </MotionContext>
);

const numberOf = (): Element | undefined => documentParts(MotionClass.Count)[0];

describe('the section form with a dimension line (home-sections R-06, R-12)', () => {
  const state: EntranceTestState = {
    core: fakeCore(),
    queries: fakeMediaQueries({
      [MediaQuery.Smoother]: false,
      [MediaQuery.ReducedMotion]: false,
    }),
  };

  beforeEach(() => {
    Object.assign(state, {
      core: fakeCore(),
      queries: fakeMediaQueries({
        [MediaQuery.Smoother]: false,
        [MediaQuery.ReducedMotion]: false,
      }),
    });
    vi.stubGlobal('innerHeight', VIEWPORT_HEIGHT);
    runFramesAtOnce();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('a section on the screen when GSAP is ready gets no start state and no trigger, and its count stays at 8', () => {
    placeAt(0, NUMBER_WIDTH);
    render(<SectionWithLine motion={asModules(state.core)} />);
    expect(state.core.gsap.set).not.toHaveBeenCalled();
    expect(state.core.ScrollTrigger.create).not.toHaveBeenCalled();
    expect(numberOf()?.textContent).toBe('8');
  });

  it('a section fully below the screen hides its words, its group, its line, and starts its count at 0 with the width of 8', () => {
    placeAt(VIEWPORT_HEIGHT, NUMBER_WIDTH);
    render(<SectionWithLine motion={asModules(state.core)} />);
    expect(state.core.gsap.set.mock.calls).toEqual([
      [documentParts(MotionClass.Word), { yPercent: WORD_START_PERCENT }],
      [documentParts(MotionClass.Group), { opacity: 0, y: GROUP_RISE_PX }],
      [documentParts(MotionClass.Line), { clipPath: ClipPath.HiddenFromEnd }],
      [numberOf(), { minWidth: NUMBER_WIDTH }],
    ]);
    expect(numberOf()?.textContent).toBe('0');
    expect(triggerOf(state.core)).toMatchObject({
      start: ENTRANCE_START,
      once: true,
    });
  });

  it('reads the width of the count before it writes any start state', () => {
    const measure = placeAt(VIEWPORT_HEIGHT, NUMBER_WIDTH);
    render(<SectionWithLine motion={asModules(state.core)} />);
    expect(Math.max(...measure.mock.invocationCallOrder)).toBeLessThan(
      Math.min(...state.core.gsap.set.mock.invocationCallOrder),
    );
  });

  it('plays the words, the group, then the line and the count from 480ms for 500ms', () => {
    placeAt(VIEWPORT_HEIGHT, NUMBER_WIDTH);
    render(<SectionWithLine motion={asModules(state.core)} />);
    triggerOf(state.core).onEnter();
    const [timeline] = timelinesOf(state.core);
    expect(state.core.gsap.timeline).toHaveBeenCalledWith({
      defaults: { ease: EASE_OUT_EXPO },
    });
    expect(timeline?.to.mock.calls).toEqual([
      [
        documentParts(MotionClass.Word),
        { yPercent: 0, duration: WORD_SECONDS, stagger: WORD_STEP_SECONDS },
        0,
      ],
      [
        documentParts(MotionClass.Group),
        { opacity: 1, y: 0, duration: GROUP_SECONDS },
        GROUP_START_SECONDS,
      ],
      [
        documentParts(MotionClass.Line),
        { clipPath: ClipPath.Shown, duration: LINE_SECONDS },
        sectionLineStart(1),
      ],
      [
        { value: 0 },
        { value: 8, duration: LINE_SECONDS, onUpdate: expect.any(Function) },
        sectionLineStart(1),
      ],
    ]);
    expect(sectionLineStart(1)).toBeCloseTo(ONE_WORD_LINE_START, PRECISION);
    expect(LINE_SECONDS).toBe(0.5);
  });

  it('counts in whole numbers and ends at 8', () => {
    placeAt(VIEWPORT_HEIGHT, NUMBER_WIDTH);
    render(<SectionWithLine motion={asModules(state.core)} />);
    triggerOf(state.core).onEnter();
    const [progress, vars] = countCallOf(state.core);
    Object.assign(progress, { value: PART_WAY });
    vars.onUpdate();
    expect(numberOf()?.textContent).toBe('4');
    Object.assign(progress, { value: vars.value });
    vars.onUpdate();
    expect(numberOf()?.textContent).toBe(formatCount(ROLE_COUNT.count));
  });

  it('with reduced motion at onEnter, shows 8 at once and fades the words, the group and the line in together in 300ms on the built-in ease', () => {
    placeAt(VIEWPORT_HEIGHT, NUMBER_WIDTH);
    render(<SectionWithLine motion={asModules(state.core)} />);
    state.queries.answerAs(MediaQuery.ReducedMotion, true);
    triggerOf(state.core).onEnter();
    const [timeline] = timelinesOf(state.core);
    expect(numberOf()?.textContent).toBe('8');
    expect(timeline?.set.mock.calls).toEqual([
      [documentParts(MotionClass.Word), { yPercent: 0, opacity: 0 }],
      [documentParts(MotionClass.Group), { y: 0 }],
      [
        documentParts(MotionClass.Line),
        { clipPath: ClipPath.Shown, opacity: 0 },
      ],
    ]);
    expect(timeline?.to.mock.calls).toEqual([
      [
        [
          ...documentParts(MotionClass.Word),
          ...documentParts(MotionClass.Group),
          ...documentParts(MotionClass.Line),
        ],
        { opacity: 1, duration: REDUCED_SECONDS, ease: EASE_STANDARD },
        0,
      ],
    ]);
  });

  it('an unmount before the play reverts the context and puts the count back at 8', () => {
    placeAt(VIEWPORT_HEIGHT, NUMBER_WIDTH);
    const { unmount } = render(
      <SectionWithLine motion={asModules(state.core)} />,
    );
    const number = numberOf();
    expect(number?.textContent).toBe('0');
    unmount();
    expect(contextsOf(state.core)[0]?.revert).toHaveBeenCalledTimes(1);
    expect(number?.textContent).toBe('8');
  });
});

describe('a count with no line around it (home-sections R-06)', () => {
  beforeEach(() => {
    fakeMediaQueries({
      [MediaQuery.Smoother]: false,
      [MediaQuery.ReducedMotion]: false,
    });
    vi.stubGlobal('innerHeight', VIEWPORT_HEIGHT);
    runFramesAtOnce();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('is not hidden, so it keeps its end value, because only a line plays a count', () => {
    const core = fakeCore();
    placeAt(VIEWPORT_HEIGHT, NUMBER_WIDTH);
    render(
      <MotionContext value={asModules(core)}>
        <Entrance form={EntranceForm.Section} element={EntranceElement.Section}>
          <SectionHeading>Experience</SectionHeading>
          <DimensionLine value={ROLE_COUNT} />
        </Entrance>
      </MotionContext>,
    );
    expect(numberOf()?.textContent).toBe('8');
    expect(core.gsap.set).toHaveBeenCalledTimes(2);
  });
});

describe('the start of a section line (home-sections R-06)', () => {
  it('is the last fifth of the heading timeline: one word of 600ms, and 45ms for each word after the first', () => {
    expect(SECTION_LINE_START_FRACTION).toBe(0.8);
    expect(sectionLineStart(1)).toBeCloseTo(ONE_WORD_LINE_START, PRECISION);
    expect(sectionLineStart(3)).toBeCloseTo(THREE_WORD_LINE_START, PRECISION);
  });
});
