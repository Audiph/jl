import { render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Entrance } from '../../components/entrance';
import { SectionHeading } from '../../components/section-heading';
import { SectionId } from '../../routes';
import { type MotionModules, MotionContext } from '../motion-context';
import {
  ENTRANCE_START,
  EntranceElement,
  EntranceForm,
  GROUP_RISE_PX,
  GROUP_SECONDS,
  GROUP_START_SECONDS,
  MediaQuery,
  MotionClass,
  REDUCED_SECONDS,
  WORD_SECONDS,
  WORD_START_PERCENT,
  WORD_STEP_SECONDS,
} from '../settings';
import {
  asModules,
  contextsOf,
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
import { holdFrames, runFramesAtOnce } from './helpers/frames';
import { fakeMediaQueries } from './helpers/media-queries';

interface SectionProps {
  readonly motion: MotionModules | null;
}

const Section = ({ motion }: SectionProps) => (
  <MotionContext value={motion}>
    <Entrance
      form={EntranceForm.Section}
      element={EntranceElement.Section}
      id={SectionId.Work}
    >
      <SectionHeading>How I work</SectionHeading>
      <div className={MotionClass.Group}>
        <p>Body</p>
      </div>
    </Entrance>
  </MotionContext>
);

const noMovement = (vars: Readonly<Record<string, unknown>>): boolean =>
  !('y' in vars) && !('yPercent' in vars && vars.yPercent !== 0);

describe('useEntrance (motion-foundation)', () => {
  const state: EntranceTestState = {
    core: fakeCore(),
    queries: fakeMediaQueries({
      [MediaQuery.Smoother]: true,
      [MediaQuery.ReducedMotion]: false,
    }),
  };

  beforeEach(() => {
    Object.assign(state, {
      core: fakeCore(),
      queries: fakeMediaQueries({
        [MediaQuery.Smoother]: true,
        [MediaQuery.ReducedMotion]: false,
      }),
    });
    vi.stubGlobal('innerHeight', VIEWPORT_HEIGHT);
    runFramesAtOnce();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe('a section on the screen when GSAP is ready keeps its final state (R-04, I-03)', () => {
    it.each([-200, 0, VIEWPORT_HEIGHT - 1])(
      'a section at top %ipx gets no start state and no trigger',
      (top) => {
        placeAt(top);
        render(<Section motion={asModules(state.core)} />);
        expect(state.core.gsap.context).not.toHaveBeenCalled();
        expect(state.core.gsap.set).not.toHaveBeenCalled();
        expect(state.core.ScrollTrigger.create).not.toHaveBeenCalled();
      },
    );

    it('nothing happens before GSAP is ready, or when it never loads (R-13)', () => {
      placeAt(VIEWPORT_HEIGHT);
      render(<Section motion={null} />);
      expect(state.core.gsap.context).not.toHaveBeenCalled();
    });
  });

  describe('a section fully below the screen (R-03, I-03)', () => {
    it('gets its start state and one trigger, in one context scoped to the section', () => {
      placeAt(VIEWPORT_HEIGHT);
      render(<Section motion={asModules(state.core)} />);
      const section = document.getElementById(SectionId.Work);
      expect(state.core.gsap.context).toHaveBeenCalledTimes(1);
      expect(state.core.gsap.context.mock.calls[0]?.[1]).toBe(section);
      expect(state.core.gsap.set.mock.calls).toEqual([
        [documentParts(MotionClass.Word), { yPercent: WORD_START_PERCENT }],
        [documentParts(MotionClass.Group), { opacity: 0, y: GROUP_RISE_PX }],
      ]);
      expect(state.core.ScrollTrigger.create).toHaveBeenCalledTimes(1);
      expect(triggerOf(state.core)).toMatchObject({
        trigger: section,
        start: ENTRANCE_START,
        once: true,
      });
    });

    it('starts when the top of the section reaches 85% of the screen, kept reachable by clamp()', () => {
      expect(ENTRANCE_START).toBe('clamp(top 85%)');
    });

    it('its trigger plays the full form: the words rise from their masks, then the group rises with opacity', () => {
      placeAt(VIEWPORT_HEIGHT);
      render(<Section motion={asModules(state.core)} />);
      triggerOf(state.core).onEnter();
      const [timeline] = timelinesOf(state.core);
      expect(state.core.gsap.timeline).toHaveBeenCalledWith({
        defaults: { ease: EASE_OUT_EXPO },
      });
      expect(timeline?.set).not.toHaveBeenCalled();
      expect(timeline?.to.mock.calls).toEqual([
        [
          documentParts(MotionClass.Word),
          {
            yPercent: 0,
            duration: WORD_SECONDS,
            stagger: WORD_STEP_SECONDS,
          },
          0,
        ],
        [
          documentParts(MotionClass.Group),
          { opacity: 1, y: 0, duration: GROUP_SECONDS },
          GROUP_START_SECONDS,
        ],
      ]);
    });

    it('a section with no line gets no line tween, no count tween and no start state for either (home-sections R-06)', () => {
      placeAt(VIEWPORT_HEIGHT);
      render(<Section motion={asModules(state.core)} />);
      triggerOf(state.core).onEnter();
      const targets = [
        ...state.core.gsap.set.mock.calls,
        ...(timelinesOf(state.core)[0]?.to.mock.calls ?? []),
      ].map(([target]) => target);
      expect(targets).toEqual([
        documentParts(MotionClass.Word),
        documentParts(MotionClass.Group),
        documentParts(MotionClass.Word),
        documentParts(MotionClass.Group),
      ]);
    });

    it('the times are those of the Motion table: 600ms words 45ms apart, the group at 150ms for 600ms, a rise of 8px', () => {
      expect([
        WORD_SECONDS,
        WORD_STEP_SECONDS,
        GROUP_START_SECONDS,
        GROUP_SECONDS,
        GROUP_RISE_PX,
      ]).toEqual([0.6, 0.045, 0.15, 0.6, 8]);
    });
  });

  describe('reduced motion (R-06, R-14)', () => {
    it('with reduced motion when the trigger fires, plays one opacity change of 300ms on the built-in ease for the heading and the group, with no movement (hero R-04)', () => {
      state.queries.answerAs(MediaQuery.ReducedMotion, true);
      placeAt(VIEWPORT_HEIGHT);
      render(<Section motion={asModules(state.core)} />);
      triggerOf(state.core).onEnter();
      const [timeline] = timelinesOf(state.core);
      expect(timeline?.to.mock.calls).toEqual([
        [
          [
            ...documentParts(MotionClass.Word),
            ...documentParts(MotionClass.Group),
          ],
          { opacity: 1, duration: REDUCED_SECONDS, ease: EASE_STANDARD },
          0,
        ],
      ]);
      expect(
        timeline?.to.mock.calls.every(([, vars]) => noMovement(vars)),
      ).toBe(true);
      expect(timeline?.set.mock.calls).toEqual([
        [documentParts(MotionClass.Word), { yPercent: 0, opacity: 0 }],
        [documentParts(MotionClass.Group), { y: 0 }],
      ]);
      expect(REDUCED_SECONDS).toBe(0.3);
    });

    it('reduced motion set after the trigger is made gives the reduced form', () => {
      placeAt(VIEWPORT_HEIGHT);
      render(<Section motion={asModules(state.core)} />);
      state.queries.answerAs(MediaQuery.ReducedMotion, true);
      triggerOf(state.core).onEnter();
      const [timeline] = timelinesOf(state.core);
      expect(timeline?.to.mock.calls).toHaveLength(1);
      expect(timeline?.to.mock.calls[0]?.[1]).toEqual({
        opacity: 1,
        duration: REDUCED_SECONDS,
        ease: EASE_STANDARD,
      });
    });

    it('when the smoother stops before the play, the trigger is made again on the native scroll (Jeff, option (a))', () => {
      placeAt(VIEWPORT_HEIGHT);
      const modules = asModules(state.core, true);
      const { rerender } = render(<Section motion={modules} />);
      rerender(<Section motion={{ ...modules, smoothing: false }} />);
      const [first] = contextsOf(state.core);
      expect(first?.revert).toHaveBeenCalledTimes(1);
      expect(state.core.ScrollTrigger.create).toHaveBeenCalledTimes(2);
      expect(triggerOf(state.core, 1)).toMatchObject({
        start: ENTRANCE_START,
        once: true,
      });
    });

    it('when the smoother stops and the section is partly on the screen, it shows its final state', () => {
      const position = placeAt(VIEWPORT_HEIGHT);
      const modules = asModules(state.core, true);
      const { rerender } = render(<Section motion={modules} />);
      position.mockReturnValue({ top: VIEWPORT_HEIGHT - 100 } as DOMRect);
      rerender(<Section motion={{ ...modules, smoothing: false }} />);
      expect(contextsOf(state.core)[0]?.revert).toHaveBeenCalledTimes(1);
      expect(state.core.ScrollTrigger.create).toHaveBeenCalledTimes(1);
      expect(state.core.gsap.set).toHaveBeenCalledTimes(2);
    });
  });

  describe('one play for each view (R-05)', () => {
    it('after the play, a new context value makes no new trigger and no start state', () => {
      placeAt(VIEWPORT_HEIGHT);
      const modules = asModules(state.core, true);
      const { rerender } = render(<Section motion={modules} />);
      triggerOf(state.core).onEnter();
      state.queries.answerAs(MediaQuery.ReducedMotion, true);
      rerender(<Section motion={{ ...modules, smoothing: false }} />);
      expect(state.core.ScrollTrigger.create).toHaveBeenCalledTimes(1);
      expect(state.core.gsap.set).toHaveBeenCalledTimes(2);
    });
  });

  describe('cleanup (I-05)', () => {
    it('an unmount reverts the context of the section', () => {
      placeAt(VIEWPORT_HEIGHT);
      const { unmount } = render(<Section motion={asModules(state.core)} />);
      unmount();
      expect(contextsOf(state.core).map((context) => context.revert)).toEqual([
        expect.any(Function),
      ]);
      expect(contextsOf(state.core)[0]?.revert).toHaveBeenCalledTimes(1);
    });

    it('an unmount before the next frame cancels the frame, so nothing is hidden', () => {
      const frames = holdFrames();
      placeAt(VIEWPORT_HEIGHT);
      const { unmount } = render(<Section motion={asModules(state.core)} />);
      unmount();
      frames.run();
      expect(frames.cancel).toHaveBeenCalledTimes(1);
      expect(state.core.gsap.context).not.toHaveBeenCalled();
      expect(state.core.gsap.set).not.toHaveBeenCalled();
    });
  });

  describe('the position is read one frame after GSAP is ready', () => {
    it('a section the browser scrolls into view in that frame, as on Back, keeps its final state', () => {
      const frames = holdFrames();
      placeAt(VIEWPORT_HEIGHT);
      render(<Section motion={asModules(state.core)} />);
      expect(state.core.gsap.set).not.toHaveBeenCalled();
      placeAt(0);
      frames.run();
      expect(state.core.gsap.context).not.toHaveBeenCalled();
      expect(state.core.gsap.set).not.toHaveBeenCalled();
      expect(state.core.ScrollTrigger.create).not.toHaveBeenCalled();
    });

    it('a section still below the screen in that frame gets its start state and its trigger', () => {
      const frames = holdFrames();
      placeAt(0);
      render(<Section motion={asModules(state.core)} />);
      placeAt(VIEWPORT_HEIGHT);
      frames.run();
      expect(state.core.gsap.context).toHaveBeenCalledTimes(1);
      expect(state.core.ScrollTrigger.create).toHaveBeenCalledTimes(1);
    });
  });

  describe('print', () => {
    it('before a print, a section that has not played shows its final state and does not play later', () => {
      placeAt(VIEWPORT_HEIGHT);
      const { rerender } = render(<Section motion={asModules(state.core)} />);
      window.dispatchEvent(new Event('beforeprint'));
      expect(contextsOf(state.core)[0]?.revert).toHaveBeenCalledTimes(1);
      rerender(<Section motion={{ ...asModules(state.core) }} />);
      expect(state.core.gsap.context).toHaveBeenCalledTimes(1);
    });

    it('after an unmount, a print does nothing more', () => {
      placeAt(VIEWPORT_HEIGHT);
      const { unmount } = render(<Section motion={asModules(state.core)} />);
      unmount();
      window.dispatchEvent(new Event('beforeprint'));
      expect(contextsOf(state.core)[0]?.revert).toHaveBeenCalledTimes(1);
    });
  });
});
