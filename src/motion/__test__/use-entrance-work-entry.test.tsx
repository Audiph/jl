import { render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DimensionLine } from '../../components/dimension-line';
import { Entrance } from '../../components/entrance';
import { HeadingLevel, SectionHeading } from '../../components/section-heading';
import type { EntryValue, LineCount } from '../../copy';
import { formatCount } from '../../format';
import { SectionId } from '../../routes';
import { type MotionModules, MotionContext } from '../motion-context';
import {
  CAPTURE_SECONDS,
  ClipPath,
  ENTRANCE_START,
  EntranceElement,
  EntranceForm,
  ENTRY_WORD_START_SECONDS,
  GROUP_RISE_PX,
  LINE_SECONDS,
  LINE_START_SECONDS,
  MediaQuery,
  META_RISE_PX,
  META_SECONDS,
  META_START_SECONDS,
  MotionClass,
  REDUCED_SECONDS,
  WORD_SECONDS,
  WORD_START_PERCENT,
  WORD_STEP_SECONDS,
} from '../settings';
import {
  asModules,
  contextsOf,
  countCallOf,
  EASE_OUT_EXPO,
  EASE_STANDARD,
  type EntranceTestState,
  fakeCore,
  partsIn,
  placeAt,
  timelinesOf,
  triggerOf,
  VIEWPORT_HEIGHT,
} from './helpers/fake-gsap';
import { runFramesAtOnce } from './helpers/frames';
import { fakeMediaQueries } from './helpers/media-queries';

const NUMBER_WIDTH = 37;
const COUNT: LineCount = { count: 2_048, after: ' tests' };
const PART_WAY = 1_234.6;
const ENTRY_TITLE = 'A bot that stays up';

interface EntryPartsProps {
  readonly value?: EntryValue;
}

interface EntryProps extends EntryPartsProps {
  readonly motion: MotionModules | null;
}

const EntryParts = ({ value = COUNT }: EntryPartsProps) => (
  <Entrance form={EntranceForm.WorkEntry} element={EntranceElement.ListItem}>
    <div className={MotionClass.Frame}>
      <span>capture</span>
    </div>
    <SectionHeading level={HeadingLevel.Entry}>{ENTRY_TITLE}</SectionHeading>
    <p className={MotionClass.Meta}>ravel, my own product, 2026</p>
    <div className={MotionClass.Line}>
      <DimensionLine value={value} />
    </div>
  </Entrance>
);

const Entry = ({ motion, value }: EntryProps) => (
  <MotionContext value={motion}>
    <ol>
      <EntryParts value={value} />
    </ol>
  </MotionContext>
);

const SectionWithEntry = ({ motion }: EntryProps) => (
  <MotionContext value={motion}>
    <Entrance
      form={EntranceForm.Section}
      element={EntranceElement.Section}
      id={SectionId.Work}
    >
      <SectionHeading>Work</SectionHeading>
      <div className={MotionClass.Group}>
        <p>Body</p>
      </div>
      <ol>
        <EntryParts />
      </ol>
    </Entrance>
  </MotionContext>
);

const entryOf = (): HTMLElement => document.querySelector('li') as HTMLElement;

const entryParts = (part: MotionClass): ReadonlyArray<Element> =>
  partsIn(entryOf(), part);

const numberOf = (): Element | undefined => entryParts(MotionClass.Count)[0];

const numberTextWhenMeasured = () => {
  const seen = vi.fn();
  placeAt(VIEWPORT_HEIGHT, NUMBER_WIDTH).mockImplementation(() => {
    seen(numberOf()?.textContent);
    return { top: VIEWPORT_HEIGHT, width: NUMBER_WIDTH } as DOMRect;
  });
  return seen;
};

describe('useEntrance, the form of a work entry (work R-08, R-09, R-10)', () => {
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

  describe('an entry on the screen when GSAP is ready keeps its end state (R-10)', () => {
    it.each([-200, 0, VIEWPORT_HEIGHT - 1])(
      'an entry at top %ipx gets no start state and no trigger, and its value stays at its end',
      (top) => {
        placeAt(top, NUMBER_WIDTH);
        render(<Entry motion={asModules(state.core)} />);
        expect(state.core.gsap.context).not.toHaveBeenCalled();
        expect(state.core.gsap.set).not.toHaveBeenCalled();
        expect(state.core.ScrollTrigger.create).not.toHaveBeenCalled();
        expect(numberOf()?.textContent).toBe(formatCount(COUNT.count));
      },
    );

    it('nothing moves when GSAP does not load (R-11)', () => {
      placeAt(VIEWPORT_HEIGHT, NUMBER_WIDTH);
      render(<Entry motion={null} />);
      expect(state.core.gsap.context).not.toHaveBeenCalled();
      expect(numberOf()?.textContent).toBe(formatCount(COUNT.count));
    });
  });

  describe('an entry fully below the screen (R-08)', () => {
    it('gets the start state of its five parts, in one context scoped to the entry', () => {
      placeAt(VIEWPORT_HEIGHT, NUMBER_WIDTH);
      render(<Entry motion={asModules(state.core)} />);
      expect(state.core.gsap.context.mock.calls[0]?.[1]).toBe(entryOf());
      expect(state.core.gsap.set.mock.calls).toEqual([
        [entryParts(MotionClass.Frame), { clipPath: 'inset(0 0 100% 0)' }],
        [entryParts(MotionClass.Word), { yPercent: WORD_START_PERCENT }],
        [entryParts(MotionClass.Meta), { opacity: 0, y: META_RISE_PX }],
        [entryParts(MotionClass.Line), { clipPath: 'inset(0 100% 0 0)' }],
        [numberOf(), { minWidth: NUMBER_WIDTH }],
      ]);
    });

    it('starts its number at 0, with the width of its end value as its minimum width (R-09)', () => {
      const seen = numberTextWhenMeasured();
      render(<Entry motion={asModules(state.core)} />);
      expect(seen.mock.calls.flat()).toEqual([
        formatCount(COUNT.count),
        formatCount(COUNT.count),
      ]);
      expect(numberOf()?.textContent).toBe('0');
      expect(state.core.gsap.set).toHaveBeenCalledWith(numberOf(), {
        minWidth: NUMBER_WIDTH,
      });
    });

    it('reads every width before it writes any start state, so the start state forces no layout between writes', () => {
      const measure = placeAt(VIEWPORT_HEIGHT, NUMBER_WIDTH);
      render(<Entry motion={asModules(state.core)} />);
      expect(Math.max(...measure.mock.invocationCallOrder)).toBeLessThan(
        Math.min(...state.core.gsap.set.mock.invocationCallOrder),
      );
    });

    it('gets one trigger at 85% of the screen, that plays once', () => {
      placeAt(VIEWPORT_HEIGHT, NUMBER_WIDTH);
      render(<Entry motion={asModules(state.core)} />);
      expect(state.core.ScrollTrigger.create).toHaveBeenCalledTimes(1);
      expect(triggerOf(state.core)).toMatchObject({
        trigger: entryOf(),
        start: ENTRANCE_START,
        once: true,
      });
      expect(ENTRANCE_START).toBe('clamp(top 85%)');
    });

    it('its trigger makes the five tweens at the times of the work entry table', () => {
      placeAt(VIEWPORT_HEIGHT, NUMBER_WIDTH);
      render(<Entry motion={asModules(state.core)} />);
      triggerOf(state.core).onEnter();
      const [timeline] = timelinesOf(state.core);
      expect(state.core.gsap.timeline).toHaveBeenCalledWith({
        defaults: { ease: EASE_OUT_EXPO },
      });
      expect(timeline?.set).not.toHaveBeenCalled();
      expect(timeline?.to.mock.calls).toEqual([
        [
          entryParts(MotionClass.Frame),
          { clipPath: 'inset(0)', duration: CAPTURE_SECONDS },
          0,
        ],
        [
          entryParts(MotionClass.Word),
          {
            yPercent: 0,
            duration: WORD_SECONDS,
            stagger: WORD_STEP_SECONDS,
          },
          ENTRY_WORD_START_SECONDS,
        ],
        [
          entryParts(MotionClass.Meta),
          { opacity: 1, y: 0, duration: META_SECONDS },
          META_START_SECONDS,
        ],
        [
          entryParts(MotionClass.Line),
          { clipPath: 'inset(0)', duration: LINE_SECONDS },
          LINE_START_SECONDS,
        ],
        [
          { value: 0 },
          {
            value: COUNT.count,
            duration: LINE_SECONDS,
            onUpdate: expect.any(Function),
          },
          LINE_START_SECONDS,
        ],
      ]);
    });

    it('the times are those of the Motion table: capture 0 for 800ms, title from 150ms, meta at 300ms for 500ms with a rise of 6px, line and count at 640ms for 500ms', () => {
      expect([
        CAPTURE_SECONDS,
        ENTRY_WORD_START_SECONDS,
        WORD_SECONDS,
        WORD_STEP_SECONDS,
        META_START_SECONDS,
        META_SECONDS,
        META_RISE_PX,
        LINE_START_SECONDS,
        LINE_SECONDS,
      ]).toEqual([0.8, 0.15, 0.6, 0.045, 0.3, 0.5, 6, 0.64, 0.5]);
      expect(Object.values(ClipPath)).toEqual([
        'inset(0 0 100% 0)',
        'inset(0 100% 0 0)',
        'inset(0)',
      ]);
    });

    it('each step of the count writes the nearest integer in formatCount, and the last step the value (R-09)', () => {
      placeAt(VIEWPORT_HEIGHT, NUMBER_WIDTH);
      render(<Entry motion={asModules(state.core)} />);
      triggerOf(state.core).onEnter();
      const [progress, vars] = countCallOf(state.core);
      Object.assign(progress, { value: PART_WAY });
      vars.onUpdate();
      expect(numberOf()?.textContent).toBe('1,235');
      Object.assign(progress, { value: vars.value });
      vars.onUpdate();
      expect(numberOf()?.textContent).toBe(formatCount(COUNT.count));
    });

    it('a value with no number counts nothing, and makes four tweens', () => {
      placeAt(VIEWPORT_HEIGHT, NUMBER_WIDTH);
      render(<Entry motion={asModules(state.core)} value="Apr to Jun 2026" />);
      expect(state.core.gsap.set).toHaveBeenCalledTimes(4);
      triggerOf(state.core).onEnter();
      expect(timelinesOf(state.core)[0]?.to).toHaveBeenCalledTimes(4);
      expect(countCallOf(state.core)).toBeUndefined();
    });
  });

  describe('reduced motion at onEnter (R-10)', () => {
    it('sets each part at its end at opacity 0, the number at its end, and fades all parts in together in 300ms on the built-in ease', () => {
      placeAt(VIEWPORT_HEIGHT, NUMBER_WIDTH);
      render(<Entry motion={asModules(state.core)} />);
      state.queries.answerAs(MediaQuery.ReducedMotion, true);
      triggerOf(state.core).onEnter();
      const [timeline] = timelinesOf(state.core);
      expect(numberOf()?.textContent).toBe(formatCount(COUNT.count));
      expect(timeline?.set.mock.calls).toEqual([
        [entryParts(MotionClass.Frame), { clipPath: 'inset(0)', opacity: 0 }],
        [entryParts(MotionClass.Word), { yPercent: 0, opacity: 0 }],
        [entryParts(MotionClass.Meta), { y: 0 }],
        [entryParts(MotionClass.Line), { clipPath: 'inset(0)', opacity: 0 }],
      ]);
      expect(timeline?.to.mock.calls).toEqual([
        [
          [
            ...entryParts(MotionClass.Frame),
            ...entryParts(MotionClass.Word),
            ...entryParts(MotionClass.Meta),
            ...entryParts(MotionClass.Line),
          ],
          { opacity: 1, duration: REDUCED_SECONDS, ease: EASE_STANDARD },
          0,
        ],
      ]);
    });
  });

  describe('cleanup', () => {
    it('an unmount before the play reverts the context and puts the number back at its end', () => {
      placeAt(VIEWPORT_HEIGHT, NUMBER_WIDTH);
      const { unmount } = render(<Entry motion={asModules(state.core)} />);
      const number = numberOf();
      expect(number?.textContent).toBe('0');
      unmount();
      expect(contextsOf(state.core)[0]?.revert).toHaveBeenCalledTimes(1);
      expect(number?.textContent).toBe(formatCount(COUNT.count));
    });

    it('a print before the play puts the number back at its end and reverts the start state', () => {
      placeAt(VIEWPORT_HEIGHT);
      render(<Entry motion={asModules(state.core)} />);
      expect(numberOf()?.textContent).toBe('0');
      window.dispatchEvent(new Event('beforeprint'));
      expect(numberOf()?.textContent).toBe(formatCount(COUNT.count));
      expect(contextsOf(state.core)[0]?.revert).toHaveBeenCalledTimes(1);
    });

    it('a cleanup during the count puts the number at its end, not where the count stopped', () => {
      placeAt(VIEWPORT_HEIGHT, NUMBER_WIDTH);
      const modules = asModules(state.core, true);
      const { rerender } = render(<Entry motion={modules} />);
      triggerOf(state.core).onEnter();
      const [progress, vars] = countCallOf(state.core);
      Object.assign(progress, { value: PART_WAY });
      vars.onUpdate();
      expect(numberOf()?.textContent).toBe('1,235');
      rerender(<Entry motion={{ ...modules, smoothing: false }} />);
      expect(contextsOf(state.core)[0]?.revert).toHaveBeenCalledTimes(1);
      expect(state.core.ScrollTrigger.create).toHaveBeenCalledTimes(1);
      expect(numberOf()?.textContent).toBe(formatCount(COUNT.count));
    });

    it('a new context value before the play measures the end value again, not the 0', () => {
      const seen = numberTextWhenMeasured();
      const modules = asModules(state.core, true);
      const { rerender } = render(<Entry motion={modules} />);
      rerender(<Entry motion={{ ...modules, smoothing: false }} />);
      expect(seen.mock.calls.flat()).toEqual(
        Array.from({ length: 4 }, () => formatCount(COUNT.count)),
      );
      expect(state.core.gsap.set).toHaveBeenCalledTimes(10);
    });
  });
});

describe('each part moves only with the entrance of its own container (work R-12, I-03)', () => {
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

  it('the section gets only its heading words and its group, and the entry gets only its own parts', () => {
    const core = fakeCore();
    placeAt(VIEWPORT_HEIGHT, NUMBER_WIDTH);
    render(<SectionWithEntry motion={asModules(core)} />);
    const section = document.getElementById(SectionId.Work);
    const heading = section?.querySelector('h2') ?? null;
    const entry = entryOf();
    const setTargets = core.gsap.set.mock.calls.map(([target]) => target);
    expect(core.gsap.context.mock.calls.map(([, scope]) => scope)).toEqual([
      entry,
      section,
    ]);
    expect(setTargets).toEqual([
      partsIn(entry, MotionClass.Frame),
      partsIn(entry, MotionClass.Word),
      partsIn(entry, MotionClass.Meta),
      partsIn(entry, MotionClass.Line),
      partsIn(entry, MotionClass.Count)[0],
      partsIn(heading, MotionClass.Word),
      [section?.querySelector(`.${MotionClass.Group}`)],
    ]);
    expect(core.gsap.set.mock.calls.at(-1)?.[1]).toEqual({
      opacity: 0,
      y: GROUP_RISE_PX,
    });
    expect(partsIn(heading, MotionClass.Word)).toHaveLength(1);
  });

  it('each entrance writes its form on its container', () => {
    render(<SectionWithEntry motion={null} />);
    expect(
      document.getElementById(SectionId.Work)?.getAttribute('data-entrance'),
    ).toBe(EntranceForm.Section);
    expect(entryOf().getAttribute('data-entrance')).toBe(
      EntranceForm.WorkEntry,
    );
  });
});
