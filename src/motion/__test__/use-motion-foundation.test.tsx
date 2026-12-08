import { act, render } from '@testing-library/react';
import Link from 'next/link';
import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Curve } from '../../theme';
import {
  type CoreModules,
  loadCore,
  loadSmoother,
  type ScrollSmootherClass,
} from '../load';
import { type MotionModules, useMotion } from '../motion-context';
import { MotionProvider } from '../motion-provider';
import {
  CurveName,
  MediaQuery,
  SMOOTH_SECONDS,
  SmootherElementId,
} from '../settings';
import {
  bringIntoView,
  CENTRE_OF_SCREEN,
  followHashLink,
  goToPageStart,
} from '../use-motion-foundation';
import {
  asCore,
  asSmoother,
  asSmootherClass,
  type FakeCore,
  fakeCore,
  type FakeSmootherClass,
  fakeSmootherClass,
} from './helpers/fake-gsap';
import { fakeMediaQueries, type MediaQueries } from './helpers/media-queries';

const navigation = vi.hoisted(() => ({ pathname: '/' }));

vi.mock('next/navigation', () => ({
  usePathname: () => navigation.pathname,
}));
vi.mock('../load', () => ({ loadCore: vi.fn(), loadSmoother: vi.fn() }));

const PADDING = '64px';
const TOP_AT_PADDING = 'top 64px';
const VIEWPORT_HEIGHT = 900;
const SCROLLED_WRAPPER = 120;

interface Deferred<T> {
  readonly promise: Promise<T>;
  readonly resolve: (value: T) => void;
  readonly reject: (reason: Error) => void;
}

const deferred = <T,>(): Deferred<T> => {
  const { promise, resolve, reject } = Promise.withResolvers<T>();
  return { promise, resolve, reject };
};

const onModules = vi.fn<(modules: MotionModules | null) => void>();

const Probe = () => {
  onModules(useMotion());
  return null;
};

const Site = () => (
  <MotionProvider>
    <div id={SmootherElementId.Wrapper}>
      <div id={SmootherElementId.Content}>
        <main id="content" tabIndex={-1}>
          <Link href="/#work">Work</Link>
          <a href="#content">Skip</a>
          <Link href="/#contact">Write to me</Link>
          <Link href="/#%E0">Broken</Link>
          <section id="work">Work</section>
        </main>
      </div>
    </div>
    <Probe />
  </MotionProvider>
);

const settle = async (): Promise<void> => {
  await act(async () => {
    await Promise.resolve();
  });
};

const nextFrame = async (): Promise<void> => {
  await act(async () => {
    await new Promise((resolve) => requestAnimationFrame(resolve));
  });
};

const lastModules = (): MotionModules | null | undefined =>
  onModules.mock.lastCall?.[0];

const linkTo = (href: string): HTMLAnchorElement =>
  document.querySelector(`a[href="${href}"]`) as HTMLAnchorElement;

const takenBySmoother = (
  target: Element,
  init: MouseEventInit = {},
): boolean => {
  const decision = vi.fn<(taken: boolean) => void>();
  window.addEventListener(
    'click',
    (event) => {
      decision(event.defaultPrevented);
      event.preventDefault();
    },
    { once: true },
  );
  target.dispatchEvent(
    new MouseEvent('click', {
      bubbles: true,
      cancelable: true,
      button: 0,
      ...init,
    }),
  );
  return decision.mock.calls[0]?.[0] ?? false;
};

const smootherAnswers = (smoother: boolean, reduced: boolean) => ({
  [MediaQuery.Smoother]: smoother,
  [MediaQuery.ReducedMotion]: reduced,
});

interface FoundationTestState {
  readonly core: FakeCore;
  readonly smoothers: FakeSmootherClass;
  readonly queries: MediaQueries;
}

enum Shown {
  Top = 'top',
  Target = 'target',
}

const workSection = (): HTMLElement =>
  document.getElementById('work') as HTMLElement;

describe('useMotionFoundation (motion-foundation)', () => {
  const state: FoundationTestState = {
    core: fakeCore(),
    smoothers: fakeSmootherClass(),
    queries: fakeMediaQueries(smootherAnswers(true, false)),
  };

  beforeEach(() => {
    Object.assign(state, {
      core: fakeCore(),
      smoothers: fakeSmootherClass(),
      queries: fakeMediaQueries(smootherAnswers(true, false)),
    });
    vi.mocked(loadCore).mockResolvedValue(asCore(state.core));
    vi.mocked(loadSmoother).mockResolvedValue(asSmootherClass(state.smoothers));
    vi.stubGlobal('innerHeight', VIEWPORT_HEIGHT);
    Object.defineProperty(document, 'fonts', {
      configurable: true,
      value: { ready: Promise.resolve() },
    });
    document.documentElement.style.scrollPaddingTop = PADDING;
    navigation.pathname = '/';
    window.history.replaceState(null, '', '/');
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    document.documentElement.removeAttribute('style');
    onModules.mockClear();
  });

  describe('the load (R-03, R-06, R-07, I-02)', () => {
    it('loads the core after hydration, registers the plugins and makes the three curves from Curve, the reduced curve included (hero R-04)', async () => {
      render(<Site />);
      await settle();
      expect(loadCore).toHaveBeenCalledTimes(1);
      expect(state.core.gsap.registerPlugin).toHaveBeenCalledWith(
        state.core.ScrollTrigger,
        state.core.CustomEase,
      );
      expect(state.core.CustomEase.create.mock.calls).toEqual([
        [CurveName.Out, Curve.Out],
        [CurveName.OutExpo, Curve.OutExpo],
        [CurveName.Standard, Curve.Standard],
      ]);
      expect(lastModules()).toMatchObject({
        gsap: state.core.gsap,
        ScrollTrigger: state.core.ScrollTrigger,
        ease: {
          out: expect.objectContaining({ id: CurveName.Out }),
          outExpo: expect.objectContaining({ id: CurveName.OutExpo }),
          standard: expect.objectContaining({ id: CurveName.Standard }),
        },
      });
    });

    it('with a pointer that hovers and no reduced motion, makes the smoother with smooth 0.6 and the two elements (R-07)', async () => {
      render(<Site />);
      await settle();
      expect(state.smoothers.create).toHaveBeenCalledTimes(1);
      expect(state.smoothers.create).toHaveBeenCalledWith({
        wrapper: `#${SmootherElementId.Wrapper}`,
        content: `#${SmootherElementId.Content}`,
        smooth: SMOOTH_SECONDS,
        onFocusIn: bringIntoView,
      });
      expect(state.core.gsap.registerPlugin).toHaveBeenCalledWith(
        state.smoothers,
      );
      expect(lastModules()?.smoothing).toBe(true);
    });

    it('makes the smoother before the modules reach the context (I-02)', async () => {
      const smoothersWhenPublished = vi.fn();
      const Order = () => {
        if (useMotion() !== null) {
          smoothersWhenPublished(state.smoothers.create.mock.calls.length);
        }
        return null;
      };
      render(
        <MotionProvider>
          <div id={SmootherElementId.Wrapper}>
            <div id={SmootherElementId.Content} />
          </div>
          <Order />
        </MotionProvider>,
      );
      await settle();
      expect(smoothersWhenPublished.mock.calls[0]).toEqual([1]);
    });

    it('starts the ScrollSmoother import with the core import, not after it', async () => {
      const core = deferred<CoreModules>();
      vi.mocked(loadCore).mockReturnValue(core.promise);
      render(<Site />);
      await settle();
      expect(loadSmoother).toHaveBeenCalledTimes(1);
      expect(state.smoothers.create).not.toHaveBeenCalled();
      await act(async () => {
        core.resolve(asCore(state.core));
        await core.promise;
      });
      await settle();
      expect(state.smoothers.create).toHaveBeenCalledTimes(1);
    });

    it('when ScrollSmoother.create() throws, the entrances get the modules with no smoother, and no listener stays', async () => {
      state.smoothers.create.mockImplementation(() => {
        throw new Error('no wrapper');
      });
      render(<Site />);
      await settle();
      await settle();
      expect(lastModules()).toMatchObject({ smoothing: false });
      expect(takenBySmoother(linkTo('/#work'))).toBe(false);
      state.queries.change(MediaQuery.ReducedMotion, true);
      expect(state.core.ScrollTrigger.refresh).toHaveBeenCalledTimes(1);
    });

    it('on a touch device does not load ScrollSmoother, and the entrances still get the modules (R-07)', async () => {
      fakeMediaQueries(smootherAnswers(false, false));
      render(<Site />);
      await settle();
      expect(loadSmoother).not.toHaveBeenCalled();
      expect(lastModules()).toMatchObject({ smoothing: false });
    });

    it('under reduced motion at load does not load ScrollSmoother (R-06)', async () => {
      fakeMediaQueries(smootherAnswers(false, true));
      render(<Site />);
      await settle();
      expect(loadSmoother).not.toHaveBeenCalled();
      expect(lastModules()).toMatchObject({ smoothing: false });
    });

    it('makes no smoother when the query stops agreeing during the import (R-07)', async () => {
      const pending = deferred<ScrollSmootherClass>();
      vi.mocked(loadSmoother).mockReturnValue(pending.promise);
      render(<Site />);
      await settle();
      state.queries.answerAs(MediaQuery.Smoother, false);
      await act(async () => {
        pending.resolve(asSmootherClass(state.smoothers));
        await pending.promise;
      });
      await settle();
      expect(state.smoothers.create).not.toHaveBeenCalled();
      expect(lastModules()).toMatchObject({ smoothing: false });
    });

    it('makes no smoother when reduced motion goes on during the import (R-14)', async () => {
      const pending = deferred<ScrollSmootherClass>();
      vi.mocked(loadSmoother).mockReturnValue(pending.promise);
      render(<Site />);
      await settle();
      state.queries.answerAs(MediaQuery.Smoother, false);
      state.queries.change(MediaQuery.ReducedMotion, true);
      await act(async () => {
        pending.resolve(asSmootherClass(state.smoothers));
        await pending.promise;
      });
      await settle();
      expect(state.smoothers.create).not.toHaveBeenCalled();
      expect(lastModules()).toMatchObject({ smoothing: false });
    });

    it('calls ScrollTrigger.refresh() when the fonts are ready (R-03)', async () => {
      const fonts = deferred<void>();
      Object.defineProperty(document, 'fonts', {
        configurable: true,
        value: { ready: fonts.promise },
      });
      render(<Site />);
      await settle();
      expect(state.core.ScrollTrigger.refresh).not.toHaveBeenCalled();
      await act(async () => {
        fonts.resolve();
        await fonts.promise;
      });
      expect(state.core.ScrollTrigger.refresh).toHaveBeenCalledTimes(1);
    });
  });

  describe('a failed import (R-13)', () => {
    it('a rejected core import leaves the context empty and shows no error', async () => {
      const consoleError = vi.spyOn(console, 'error');
      vi.mocked(loadCore).mockRejectedValue(new Error('chunk failed'));
      render(<Site />);
      await settle();
      await settle();
      expect(lastModules()).toBeNull();
      expect(state.smoothers.create).not.toHaveBeenCalled();
      expect(consoleError).not.toHaveBeenCalled();
    });

    it('a rejected ScrollSmoother import gives the modules with no smoother', async () => {
      vi.mocked(loadSmoother).mockRejectedValue(new Error('chunk failed'));
      render(<Site />);
      await settle();
      await settle();
      expect(state.smoothers.create).not.toHaveBeenCalled();
      expect(lastModules()).toMatchObject({
        gsap: state.core.gsap,
        smoothing: false,
      });
      expect(takenBySmoother(linkTo('/#work'))).toBe(false);
    });
  });

  describe('reduced motion during a visit (R-14, I-06)', () => {
    it('kills the smoother, refreshes the triggers, tells the entrances and removes the listeners', async () => {
      render(<Site />);
      await settle();
      state.queries.answerAs(MediaQuery.Smoother, false);
      act(() => state.queries.change(MediaQuery.ReducedMotion, true));
      expect(state.smoothers.smoother.kill).toHaveBeenCalledTimes(1);
      expect(state.core.ScrollTrigger.refresh).toHaveBeenCalled();
      expect(lastModules()).toMatchObject({ smoothing: false });
      expect(takenBySmoother(linkTo('/#work'))).toBe(false);
      window.dispatchEvent(new PopStateEvent('popstate'));
      await nextFrame();
      expect(state.smoothers.smoother.scrollTop).not.toHaveBeenCalled();
      expect(state.smoothers.smoother.scrollTo).not.toHaveBeenCalled();
    });

    it('a change back makes no smoother, and a second change kills nothing more', async () => {
      render(<Site />);
      await settle();
      act(() => state.queries.change(MediaQuery.ReducedMotion, true));
      act(() => state.queries.change(MediaQuery.ReducedMotion, false));
      act(() => state.queries.change(MediaQuery.ReducedMotion, true));
      await settle();
      expect(state.smoothers.create).toHaveBeenCalledTimes(1);
      expect(state.smoothers.smoother.kill).toHaveBeenCalledTimes(1);
    });

    it('a change to no-preference does nothing', async () => {
      render(<Site />);
      await settle();
      act(() => state.queries.change(MediaQuery.ReducedMotion, false));
      expect(state.smoothers.smoother.kill).not.toHaveBeenCalled();
      expect(lastModules()).toMatchObject({ smoothing: true });
    });
  });

  describe('cleanup (I-07)', () => {
    it('an unmount before the core import resolves makes no smoother and adds no listener', async () => {
      const pending = deferred<CoreModules>();
      vi.mocked(loadCore).mockReturnValue(pending.promise);
      const addListener = vi.spyOn(document, 'addEventListener');
      const { unmount } = render(<Site />);
      unmount();
      await act(async () => {
        pending.resolve(asCore(state.core));
        await pending.promise;
      });
      await settle();
      expect(state.smoothers.create).not.toHaveBeenCalled();
      expect(addListener).not.toHaveBeenCalledWith(
        'click',
        expect.any(Function),
        expect.anything(),
      );
    });

    it('an unmount during the ScrollSmoother import makes no smoother, and the change listener is gone', async () => {
      const pending = deferred<ScrollSmootherClass>();
      vi.mocked(loadSmoother).mockReturnValue(pending.promise);
      const { unmount } = render(<Site />);
      await settle();
      unmount();
      await act(async () => {
        pending.resolve(asSmootherClass(state.smoothers));
        await pending.promise;
      });
      await settle();
      expect(state.smoothers.create).not.toHaveBeenCalled();
      state.queries.change(MediaQuery.ReducedMotion, true);
      expect(state.core.ScrollTrigger.refresh).not.toHaveBeenCalled();
    });

    it('an unmount after the smoother exists kills it and removes the listeners', async () => {
      const { unmount } = render(<Site />);
      await settle();
      const refreshes = state.core.ScrollTrigger.refresh.mock.calls.length;
      unmount();
      expect(state.smoothers.smoother.kill).toHaveBeenCalledTimes(1);
      document.body.innerHTML = '<a href="/#work">Work</a>';
      expect(takenBySmoother(linkTo('/#work'))).toBe(false);
      state.queries.change(MediaQuery.ReducedMotion, true);
      expect(state.core.ScrollTrigger.refresh).toHaveBeenCalledTimes(refreshes);
      document.body.replaceChildren();
    });

    it('a mount, an unmount and a mount in Strict Mode make one smoother', async () => {
      render(
        <StrictMode>
          <Site />
        </StrictMode>,
      );
      await settle();
      await settle();
      expect(state.smoothers.create).toHaveBeenCalledTimes(1);
    });
  });

  describe('a hash link with the smoother on (R-08)', () => {
    it('glides to the target 64px below the top, with one history entry', async () => {
      render(<Site />);
      await settle();
      const entries = window.history.length;
      expect(takenBySmoother(linkTo('/#work'))).toBe(true);
      expect(state.smoothers.smoother.scrollTo).toHaveBeenCalledWith(
        workSection(),
        true,
        TOP_AT_PADDING,
      );
      expect(window.location.hash).toBe('#work');
      expect(window.history.length).toBe(entries + 1);
    });

    it('a second click with the same hash glides again and writes no history entry', async () => {
      render(<Site />);
      await settle();
      takenBySmoother(linkTo('/#work'));
      const entries = window.history.length;
      expect(takenBySmoother(linkTo('/#work'))).toBe(true);
      expect(state.smoothers.smoother.scrollTo).toHaveBeenCalledTimes(2);
      expect(window.history.length).toBe(entries);
    });

    it.each([
      ['a fragment only', '#content', {}],
      ['a hash with no target', '/#contact', {}],
      ['a hash that does not decode', '/#%E0', {}],
      ['a link with a modifier key', '/#work', { metaKey: true }],
    ])('does not take %s, and nothing throws', async (_name, href, init) => {
      render(<Site />);
      await settle();
      expect(takenBySmoother(linkTo(href), init)).toBe(false);
      expect(state.smoothers.smoother.scrollTo).not.toHaveBeenCalled();
    });

    it('with no scroll padding on the document, the target stops at the top', () => {
      const smoothers = fakeSmootherClass();
      document.body.innerHTML = `<div id="${SmootherElementId.Content}"><a href="/#work">Work</a><section id="work"></section></div>`;
      document.documentElement.removeAttribute('style');
      const event = new MouseEvent('click', {
        bubbles: true,
        cancelable: true,
      });
      Object.defineProperty(event, 'target', { value: linkTo('/#work') });
      followHashLink(asSmoother(smoothers.smoother), event);
      expect(smoothers.smoother.scrollTo).toHaveBeenCalledWith(
        workSection(),
        true,
        'top 0px',
      );
      document.body.replaceChildren();
    });

    it('followHashLink reads the scroll padding of the document each time', () => {
      const smoothers = fakeSmootherClass();
      document.body.innerHTML = `<div id="${SmootherElementId.Content}"><a href="/#work">Work</a><section id="work"></section></div>`;
      document.documentElement.style.scrollPaddingTop = '80px';
      const event = new MouseEvent('click', {
        bubbles: true,
        cancelable: true,
      });
      Object.defineProperty(event, 'target', { value: linkTo('/#work') });
      followHashLink(asSmoother(smoothers.smoother), event);
      expect(smoothers.smoother.scrollTo).toHaveBeenCalledWith(
        workSection(),
        true,
        'top 80px',
      );
      document.body.replaceChildren();
    });
  });

  describe('a page change with the smoother on (R-09, R-16, I-06)', () => {
    const wrapperAt = (scrollTop: number) => ({ scrollTop });

    it.each([
      ['no hash', '/', Shown.Top],
      ['a hash with a target', '/#work', Shown.Target],
      ['a hash with no target', '/#contact', Shown.Top],
      ['a hash that does not decode', '/#%E0', Shown.Top],
    ])(
      'goToPageStart with %s puts the wrapper at 0 and shows the %s',
      (_name, address, shown) => {
        document.body.innerHTML = `<div id="${SmootherElementId.Content}"><section id="work"></section></div>`;
        window.history.replaceState(null, '', address);
        const smoothers = fakeSmootherClass();
        const wrapper = wrapperAt(SCROLLED_WRAPPER);
        smoothers.smoother.wrapper.mockReturnValue(
          wrapper as unknown as HTMLElement,
        );
        goToPageStart(asSmoother(smoothers.smoother));
        expect(wrapper.scrollTop).toBe(0);
        if (shown === Shown.Target) {
          expect(smoothers.smoother.scrollTo).toHaveBeenCalledWith(
            workSection(),
            false,
            TOP_AT_PADDING,
          );
          expect(smoothers.smoother.scrollTop).not.toHaveBeenCalled();
        } else {
          expect(smoothers.smoother.scrollTop).toHaveBeenCalledWith(0);
          expect(smoothers.smoother.scrollTo).not.toHaveBeenCalled();
        }
        document.body.replaceChildren();
      },
    );

    it('a change of the pathname runs the page-change step', async () => {
      const { rerender } = render(<Site />);
      await settle();
      expect(state.smoothers.smoother.scrollTop).not.toHaveBeenCalled();
      navigation.pathname = '/resume';
      rerender(<Site />);
      expect(state.smoothers.smoother.scrollTop).toHaveBeenCalledWith(0);
    });

    it('the modules reaching the context do not run it, thus a load of /#work stays where the browser put it', async () => {
      window.history.replaceState(null, '', '/#work');
      render(<Site />);
      await settle();
      expect(state.smoothers.smoother.scrollTo).not.toHaveBeenCalled();
      expect(state.smoothers.smoother.scrollTop).not.toHaveBeenCalled();
    });

    it('Back or Forward to another page leaves the step to the new page, not the old one (R-16)', async () => {
      render(<Site />);
      await settle();
      window.history.replaceState(null, '', '/resume#work');
      window.dispatchEvent(new PopStateEvent('popstate'));
      await nextFrame();
      expect(state.smoothers.smoother.scrollTop).not.toHaveBeenCalled();
      expect(state.smoothers.smoother.scrollTo).not.toHaveBeenCalled();
    });

    it('Back and Forward run it one frame later, after the browser restores its own scroll: a hash shows its target, no hash shows the top (R-16)', async () => {
      render(<Site />);
      await settle();
      window.history.replaceState(null, '', '/#work');
      window.dispatchEvent(new PopStateEvent('popstate'));
      expect(state.smoothers.smoother.scrollTo).not.toHaveBeenCalled();
      await nextFrame();
      expect(state.smoothers.smoother.scrollTo).toHaveBeenCalledWith(
        workSection(),
        false,
        TOP_AT_PADDING,
      );
      window.history.replaceState(null, '', '/');
      window.dispatchEvent(new PopStateEvent('popstate'));
      await nextFrame();
      expect(state.smoothers.smoother.scrollTop).toHaveBeenCalledWith(0);
    });

    it('a smoother killed before that frame runs no step (I-06)', async () => {
      render(<Site />);
      await settle();
      window.dispatchEvent(new PopStateEvent('popstate'));
      act(() => state.queries.change(MediaQuery.ReducedMotion, true));
      await nextFrame();
      expect(state.smoothers.smoother.scrollTop).not.toHaveBeenCalled();
    });

    it('measures the new page before it scrolls, so that a target past the old page height is reached (R-09)', () => {
      document.body.innerHTML = `<div id="${SmootherElementId.Content}"><section id="work"></section></div>`;
      window.history.replaceState(null, '', '/#work');
      const smoothers = fakeSmootherClass();
      smoothers.smoother.wrapper.mockReturnValue({
        scrollTop: 0,
      } as unknown as HTMLElement);
      goToPageStart(asSmoother(smoothers.smoother));
      expect(smoothers.smoother.refresh).toHaveBeenCalledTimes(1);
      expect(
        smoothers.smoother.refresh.mock.invocationCallOrder[0],
      ).toBeLessThan(
        smoothers.smoother.scrollTo.mock.invocationCallOrder[0] ?? 0,
      );
      document.body.replaceChildren();
    });

    it('with no smoother, a pathname change and a hash link do nothing (I-06)', async () => {
      fakeMediaQueries(smootherAnswers(false, false));
      const { rerender } = render(<Site />);
      await settle();
      navigation.pathname = '/resume';
      rerender(<Site />);
      expect(takenBySmoother(linkTo('/#work'))).toBe(false);
      expect(state.smoothers.smoother.scrollTop).not.toHaveBeenCalled();
      expect(state.smoothers.smoother.scrollTo).not.toHaveBeenCalled();
    });
  });

  describe('focus with the smoother on (R-10)', () => {
    afterEach(() => {
      document.body.replaceChildren();
    });

    const focusOn = (top: number, bottom: number) => {
      const element = document.createElement('a');
      element.href = '/';
      document.body.innerHTML = `<div id="${SmootherElementId.Content}"></div>`;
      document.getElementById(SmootherElementId.Content)?.append(element);
      element.focus();
      vi.spyOn(element, 'getBoundingClientRect').mockReturnValue({
        top,
        bottom,
      } as DOMRect);
      const event = new FocusEvent('focusin');
      Object.defineProperty(event, 'target', { value: element });
      return { element, event };
    };

    it.each([
      ['fully on the screen below the header', 400, 444, null],
      ['under the header', 20, 64, CENTRE_OF_SCREEN],
      ['below the screen', 1200, 1244, CENTRE_OF_SCREEN],
      ['taller than the screen', 0, 2000, TOP_AT_PADDING],
    ])('an element %s', (_name, top, bottom, position) => {
      const smoothers = fakeSmootherClass();
      const { element, event } = focusOn(top, bottom);
      expect(bringIntoView(asSmoother(smoothers.smoother), event)).toBe(false);
      if (position === null) {
        expect(smoothers.smoother.scrollTo).not.toHaveBeenCalled();
      } else {
        expect(smoothers.smoother.scrollTo).toHaveBeenCalledWith(
          element,
          false,
          position,
        );
      }
    });

    it('a focus that does not match :focus-visible, as a mouse click on the text of main gives, does not move the page', () => {
      const smoothers = fakeSmootherClass();
      const { element, event } = focusOn(0, 2000);
      vi.spyOn(element, 'matches').mockReturnValue(false);
      expect(bringIntoView(asSmoother(smoothers.smoother), event)).toBe(false);
      expect(element.matches).toHaveBeenCalledWith(':focus-visible');
      expect(smoothers.smoother.scrollTo).not.toHaveBeenCalled();
    });

    it('an element outside the content, such as a link of the fixed header, does not move the page', () => {
      document.body.innerHTML = `<header><a href="/">Home</a></header><div id="${SmootherElementId.Content}"></div>`;
      const link = document.querySelector('header a') as HTMLElement;
      vi.spyOn(link, 'getBoundingClientRect').mockReturnValue({
        top: 6,
        bottom: 50,
      } as DOMRect);
      const event = new FocusEvent('focusin');
      Object.defineProperty(event, 'target', { value: link });
      const smoothers = fakeSmootherClass();
      expect(bringIntoView(asSmoother(smoothers.smoother), event)).toBe(false);
      expect(smoothers.smoother.scrollTo).not.toHaveBeenCalled();
    });

    it('a focus that is not on an element is left to ScrollSmoother', () => {
      const smoothers = fakeSmootherClass();
      const event = new FocusEvent('focusin');
      Object.defineProperty(event, 'target', { value: window });
      expect(bringIntoView(asSmoother(smoothers.smoother), event)).toBe(true);
      expect(smoothers.smoother.scrollTo).not.toHaveBeenCalled();
    });
  });
});
