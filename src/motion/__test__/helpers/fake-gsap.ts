import { type Mock, vi } from 'vitest';
import type { CoreModules, ScrollSmootherClass, Smoother } from '../../load';
import type { MotionModules } from '../../motion-context';
import { SmootherElementId } from '../../settings';
import type { MediaQueries } from './media-queries';

export interface FakeTimeline {
  readonly to: Mock;
  readonly set: Mock;
}

export interface FakeContext {
  readonly revert: Mock;
}

export interface FakeSmoother {
  readonly wrapper: Mock<() => HTMLElement>;
  readonly content: Mock<() => HTMLElement>;
  readonly scrollTo: Mock;
  readonly scrollTop: Mock;
  readonly refresh: Mock;
  readonly kill: Mock;
}

export interface FakeGsap {
  readonly registerPlugin: Mock;
  readonly context: Mock;
  readonly set: Mock;
  readonly timeline: Mock<() => FakeTimeline>;
}

export interface FakeScrollTrigger {
  readonly create: Mock;
  readonly refresh: Mock;
}

export interface FakeCustomEase {
  readonly create: Mock;
}

export interface FakeCore {
  readonly gsap: FakeGsap;
  readonly ScrollTrigger: FakeScrollTrigger;
  readonly CustomEase: FakeCustomEase;
}

export interface FakeSmootherClass {
  readonly create: Mock;
  readonly get: Mock<() => FakeSmoother | undefined>;
  readonly smoother: FakeSmoother;
}

const fakeTimeline = (): FakeTimeline => {
  const timeline: FakeTimeline = {
    to: vi.fn(() => timeline),
    set: vi.fn(() => timeline),
  };
  return timeline;
};

export const EASE_OUT_EXPO = 'ease-out-expo';
export const EASE_STANDARD = 'ease-standard';

export const fakeCore = (): FakeCore => ({
  gsap: {
    registerPlugin: vi.fn(),
    context: vi.fn((build: (self: FakeContext) => void) => {
      const context: FakeContext = { revert: vi.fn() };
      build(context);
      return context;
    }),
    set: vi.fn(),
    timeline: vi.fn(fakeTimeline),
  },
  ScrollTrigger: { create: vi.fn(), refresh: vi.fn() },
  CustomEase: {
    create: vi.fn((id: string) =>
      Object.assign((progress: number) => progress, { id }),
    ),
  },
});

export const contextsOf = (core: FakeCore): ReadonlyArray<FakeContext> =>
  core.gsap.context.mock.results.map((result) => result.value as FakeContext);

export const timelinesOf = (core: FakeCore): ReadonlyArray<FakeTimeline> =>
  core.gsap.timeline.mock.results.map((result) => result.value);

export const asCore = (core: FakeCore): CoreModules =>
  core as unknown as CoreModules;

export const asModules = (core: FakeCore, smoothing = false): MotionModules =>
  ({
    gsap: core.gsap,
    ScrollTrigger: core.ScrollTrigger,
    ease: { out: 'ease-out', outExpo: EASE_OUT_EXPO, standard: EASE_STANDARD },
    smoothing,
  }) as unknown as MotionModules;

const elementOf = (id: SmootherElementId): HTMLElement =>
  document.getElementById(id) as HTMLElement;

export const fakeSmootherClass = (): FakeSmootherClass => {
  const get: Mock<() => FakeSmoother | undefined> = vi.fn(() => undefined);
  const smoother: FakeSmoother = {
    wrapper: vi.fn(() => elementOf(SmootherElementId.Wrapper)),
    content: vi.fn(() => elementOf(SmootherElementId.Content)),
    scrollTo: vi.fn(),
    scrollTop: vi.fn(),
    refresh: vi.fn(),
    kill: vi.fn(() => get.mockReturnValue(undefined)),
  };
  return {
    create: vi.fn(() => {
      get.mockReturnValue(smoother);
      return smoother;
    }),
    get,
    smoother,
  };
};

export const asSmootherClass = (fake: FakeSmootherClass): ScrollSmootherClass =>
  fake as unknown as ScrollSmootherClass;

export const asSmoother = (fake: FakeSmoother): Smoother =>
  fake as unknown as Smoother;

export const VIEWPORT_HEIGHT = 900;

export interface TriggerVars {
  readonly trigger: HTMLElement;
  readonly start: string;
  readonly once: boolean;
  readonly onEnter: () => void;
}

export interface EntranceTestState {
  readonly core: FakeCore;
  readonly queries: MediaQueries;
}

export const triggerOf = (core: FakeCore, index = 0): TriggerVars =>
  core.ScrollTrigger.create.mock.calls[index]?.[0] as TriggerVars;
