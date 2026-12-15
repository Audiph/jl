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

const canObserve = (): boolean =>
  typeof IntersectionObserver === 'function' &&
  !window.matchMedia(REDUCED_MOTION_QUERY).matches;

const isBelowScreen = (top: number): boolean => top >= window.innerHeight;

const canReachView = (top: number): boolean =>
  top + window.scrollY <=
  document.documentElement.scrollHeight - window.innerHeight * LINE_VIEW_INSET;

const shouldHide = (element: Element): boolean => {
  const { top } = element.getBoundingClientRect();
  return isBelowScreen(top) && canReachView(top);
};

const useLineInView = (
  ref: RefObject<HTMLDivElement | null>,
  plays: boolean,
): void => {
  useEffect(() => {
    const element = ref.current;
    if (element === null || !plays || !canObserve() || !shouldHide(element))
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
    return () => observer.disconnect();
  }, [ref, plays]);
};

export const InViewLine = ({ route, children }: InViewLineProps) => {
  const ref = useRef<HTMLDivElement>(null);
  useLineInView(ref, useIntroPlay(route));
  return <div ref={ref}>{children}</div>;
};
