'use client';

import { type ReactNode, type RefObject, useEffect, useRef } from 'react';
import type { IntroRoute } from '../routes';
import { useIntroPlay } from './intro-context';
import {
  LINE_VIEW_INSET,
  LINE_VIEW_MARGIN,
  LineClass,
  REDUCED_MOTION_QUERY,
} from './settings';

interface InViewLineProps {
  readonly route: IntroRoute;
  readonly children: ReactNode;
}

interface Viewport {
  readonly innerHeight: number;
  readonly scrollY: number;
  readonly scrollHeight: number;
}

const canObserve = (): boolean =>
  typeof IntersectionObserver === 'function' &&
  !window.matchMedia(REDUCED_MOTION_QUERY).matches;

const viewportNow = (): Viewport => ({
  innerHeight: window.innerHeight,
  scrollY: window.scrollY,
  scrollHeight: document.documentElement.scrollHeight,
});

const isBelowScreen = (top: number, viewport: Viewport): boolean =>
  top >= viewport.innerHeight;

const canReachView = (top: number, viewport: Viewport): boolean =>
  top + viewport.scrollY <=
  viewport.scrollHeight - viewport.innerHeight * LINE_VIEW_INSET;

export const shouldHide = (top: number, viewport: Viewport): boolean =>
  isBelowScreen(top, viewport) && canReachView(top, viewport);

const useLineInView = (plays: boolean): RefObject<HTMLDivElement | null> => {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (
      element === null ||
      !plays ||
      !canObserve() ||
      !shouldHide(element.getBoundingClientRect().top, viewportNow())
    )
      return;
    element.classList.add(LineClass.Pending);
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        element.classList.replace(LineClass.Pending, LineClass.Play);
        observer.disconnect();
      },
      { rootMargin: LINE_VIEW_MARGIN },
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      element.classList.remove(LineClass.Pending);
    };
  }, [plays]);
  return ref;
};

export const InViewLine = ({ route, children }: InViewLineProps) => (
  <div ref={useLineInView(useIntroPlay(route))}>{children}</div>
);
