import { createContext, useContext } from 'react';
import type { EaseFunction, Gsap, ScrollTriggerClass } from './load';

export interface Eases {
  readonly out: EaseFunction;
  readonly outExpo: EaseFunction;
  readonly standard: EaseFunction;
}

export interface MotionModules {
  readonly gsap: Gsap;
  readonly ScrollTrigger: ScrollTriggerClass;
  readonly ease: Eases;
  readonly smoothing: boolean;
}

export const MotionContext = createContext<MotionModules | null>(null);

export const useMotion = (): MotionModules | null => useContext(MotionContext);
