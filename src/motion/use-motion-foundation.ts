import { usePathname } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Curve } from '../theme';
import {
  type CoreModules,
  loadCore,
  loadSmoother,
  type ScrollSmootherClass,
  type Smoother,
} from './load';
import type { MotionModules } from './motion-context';
import {
  CurveName,
  MediaQuery,
  SMOOTH_SECONDS,
  SMOOTHER_ENABLED,
  SmootherElementId,
} from './settings';
import {
  FocusMove,
  focusMoveOf,
  sameDocumentHashOf,
  targetOf,
} from './scroll-targets';

export const CENTRE_OF_SCREEN = 'center center';
const NO_PADDING = 0;
const PAGE_TOP = 0;

const scrollPadding = (): number =>
  Number.parseFloat(
    getComputedStyle(document.documentElement).scrollPaddingTop,
  ) || NO_PADDING;

const topAt = (padding: number): string => `top ${padding}px`;

const KEYBOARD_FOCUS = ':focus-visible';

const smootherWanted = (): boolean =>
  SMOOTHER_ENABLED && window.matchMedia(MediaQuery.Smoother).matches;

export const goToPageStart = (smoother: Smoother): void => {
  smoother.wrapper().scrollTop = PAGE_TOP;
  smoother.refresh();
  const target = targetOf(window.location.hash, smoother.content());
  if (target === null) {
    smoother.scrollTop(PAGE_TOP);
    return;
  }
  smoother.scrollTo(target, false, topAt(scrollPadding()));
};

export const followHashLink = (smoother: Smoother, event: MouseEvent): void => {
  const url = sameDocumentHashOf(event, window.location);
  const target = url === null ? null : targetOf(url.hash, smoother.content());
  if (url === null || target === null) return;
  event.preventDefault();
  smoother.scrollTo(target, true, topAt(scrollPadding()));
  if (window.location.hash !== url.hash) {
    window.history.pushState(null, '', url.href);
  }
};

export const bringIntoView = (smoother: Smoother, event: Event): boolean => {
  if (!(event.target instanceof HTMLElement)) return true;
  if (!smoother.content().contains(event.target)) return false;
  if (!event.target.matches(KEYBOARD_FOCUS)) return false;
  const padding = scrollPadding();
  const move = focusMoveOf(
    event.target.getBoundingClientRect(),
    padding,
    window.innerHeight,
  );
  if (move === FocusMove.Centre) {
    smoother.scrollTo(event.target, false, CENTRE_OF_SCREEN);
  }
  if (move === FocusMove.Top) {
    smoother.scrollTo(event.target, false, topAt(padding));
  }
  return false;
};

interface SmootherStart {
  readonly core: CoreModules;
  readonly smootherImport: Promise<ScrollSmootherClass | null>;
  readonly lifetime: AbortSignal;
  readonly isRenderedPage: () => boolean;
  readonly onStop: () => void;
}

const createSmoother = (
  core: CoreModules,
  ScrollSmoother: ScrollSmootherClass,
): Smoother | null => {
  try {
    core.gsap.registerPlugin(ScrollSmoother);
    return ScrollSmoother.create({
      wrapper: `#${SmootherElementId.Wrapper}`,
      content: `#${SmootherElementId.Content}`,
      smooth: SMOOTH_SECONDS,
      onFocusIn: bringIntoView,
    });
  } catch {
    return null;
  }
};

const startSmoother = async ({
  core,
  smootherImport,
  lifetime,
  isRenderedPage,
  onStop,
}: SmootherStart): Promise<ScrollSmootherClass | null> => {
  const behaviours = new AbortController();
  lifetime.addEventListener('abort', () => behaviours.abort(), {
    signal: behaviours.signal,
  });
  window.matchMedia(MediaQuery.ReducedMotion).addEventListener(
    'change',
    (event) => {
      if (!event.matches) return;
      behaviours.abort();
      core.ScrollTrigger.refresh();
      onStop();
    },
    { signal: behaviours.signal },
  );
  const ScrollSmoother = await smootherImport;
  if (behaviours.signal.aborted) return null;
  const smoother =
    ScrollSmoother === null || !smootherWanted()
      ? null
      : createSmoother(core, ScrollSmoother);
  if (smoother === null) {
    behaviours.abort();
    return null;
  }
  behaviours.signal.addEventListener('abort', () => smoother.kill(), {
    once: true,
  });
  document.addEventListener(
    'click',
    (event) => followHashLink(smoother, event),
    { capture: true, signal: behaviours.signal },
  );
  window.addEventListener(
    'popstate',
    () =>
      requestAnimationFrame(() => {
        if (!behaviours.signal.aborted && isRenderedPage()) {
          goToPageStart(smoother);
        }
      }),
    { signal: behaviours.signal },
  );
  return ScrollSmoother;
};

export const useMotionFoundation = (): MotionModules | null => {
  const [modules, setModules] = useState<MotionModules | null>(null);
  const pathname = usePathname();
  const smootherClass = useRef<ScrollSmootherClass | null>(null);
  const renderedPathname = useRef(pathname);

  useEffect(() => {
    const lifetime = new AbortController();
    const start = async (): Promise<void> => {
      const smootherImport = smootherWanted()
        ? loadSmoother().catch(() => null)
        : null;
      const core = await loadCore().catch(() => null);
      if (core === null || lifetime.signal.aborted) return;
      core.gsap.registerPlugin(core.ScrollTrigger, core.CustomEase);
      const ease = {
        out: core.CustomEase.create(CurveName.Out, Curve.Out),
        outExpo: core.CustomEase.create(CurveName.OutExpo, Curve.OutExpo),
        standard: core.CustomEase.create(CurveName.Standard, Curve.Standard),
      };
      const ScrollSmoother =
        smootherImport === null
          ? null
          : await startSmoother({
              core,
              smootherImport,
              lifetime: lifetime.signal,
              isRenderedPage: () =>
                renderedPathname.current === window.location.pathname,
              onStop: () =>
                setModules((current) =>
                  current === null ? current : { ...current, smoothing: false },
                ),
            });
      if (lifetime.signal.aborted) return;
      smootherClass.current = ScrollSmoother;
      setModules({
        gsap: core.gsap,
        ScrollTrigger: core.ScrollTrigger,
        ease,
        smoothing: ScrollSmoother?.get() !== undefined,
      });
      await document.fonts.ready;
      if (!lifetime.signal.aborted) core.ScrollTrigger.refresh();
    };
    void start();
    return () => lifetime.abort();
  }, []);

  useLayoutEffect(() => {
    renderedPathname.current = pathname;
    const smoother = smootherClass.current?.get();
    if (smoother !== undefined) goToPageStart(smoother);
  }, [pathname]);

  return modules;
};
