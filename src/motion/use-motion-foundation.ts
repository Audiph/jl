import { usePathname } from 'next/navigation';
import {
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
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

const CENTRE_OF_SCREEN = 'center center';
const NO_PADDING = 0;

const scrollPadding = (): number =>
  Number.parseFloat(
    getComputedStyle(document.documentElement).scrollPaddingTop,
  ) || NO_PADDING;

const topAt = (padding: number): string => `top ${padding}px`;

const smootherWanted = (): boolean =>
  SMOOTHER_ENABLED && window.matchMedia(MediaQuery.Smoother).matches;

export const goToPageStart = (smoother: Smoother): void => {
  smoother.wrapper().scrollTop = 0;
  const target = targetOf(window.location.hash, smoother.content());
  if (target === null) {
    smoother.scrollTop(0);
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
  readonly lifetime: AbortSignal;
  readonly smootherClass: RefObject<ScrollSmootherClass | null>;
  readonly onStop: () => void;
}

const startSmoother = async ({
  core,
  lifetime,
  smootherClass,
  onStop,
}: SmootherStart): Promise<void> => {
  if (!smootherWanted()) return;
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
  const ScrollSmoother = await loadSmoother().catch(() => null);
  if (behaviours.signal.aborted) return;
  if (ScrollSmoother === null || !smootherWanted()) {
    behaviours.abort();
    return;
  }
  core.gsap.registerPlugin(ScrollSmoother);
  const smoother = ScrollSmoother.create({
    wrapper: `#${SmootherElementId.Wrapper}`,
    content: `#${SmootherElementId.Content}`,
    smooth: SMOOTH_SECONDS,
    onFocusIn: bringIntoView,
  });
  smootherClass.current = ScrollSmoother;
  behaviours.signal.addEventListener('abort', () => smoother.kill(), {
    once: true,
  });
  document.addEventListener(
    'click',
    (event) => followHashLink(smoother, event),
    { capture: true, signal: behaviours.signal },
  );
  window.addEventListener('popstate', () => goToPageStart(smoother), {
    signal: behaviours.signal,
  });
};

export const useMotionFoundation = (): MotionModules | null => {
  const [modules, setModules] = useState<MotionModules | null>(null);
  const smootherClass = useRef<ScrollSmootherClass | null>(null);
  const pathname = usePathname();

  useEffect(() => {
    const lifetime = new AbortController();
    const start = async (): Promise<void> => {
      const core = await loadCore().catch(() => null);
      if (core === null || lifetime.signal.aborted) return;
      core.gsap.registerPlugin(core.ScrollTrigger, core.CustomEase);
      const ease = {
        out: core.CustomEase.create(CurveName.Out, Curve.Out),
        outExpo: core.CustomEase.create(CurveName.OutExpo, Curve.OutExpo),
      };
      await startSmoother({
        core,
        lifetime: lifetime.signal,
        smootherClass,
        onStop: () =>
          setModules((current) =>
            current === null ? current : { ...current, smoothing: false },
          ),
      });
      if (lifetime.signal.aborted) return;
      setModules({
        gsap: core.gsap,
        ScrollTrigger: core.ScrollTrigger,
        ease,
        smoothing: smootherClass.current?.get() !== undefined,
      });
      await document.fonts.ready;
      if (!lifetime.signal.aborted) core.ScrollTrigger.refresh();
    };
    void start();
    return () => lifetime.abort();
  }, []);

  useLayoutEffect(() => {
    const smoother = smootherClass.current?.get();
    if (smoother !== undefined) goToPageStart(smoother);
  }, [pathname]);

  return modules;
};
