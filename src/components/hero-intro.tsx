'use client';

import type { ReactNode } from 'react';
import { useIntroPlay } from '../motion/intro-context';
import { introPlayClass } from '../motion/settings';
import { Route } from '../routes';
import { FIRST_SCREEN_BAND } from './section-band';

interface HeroIntroProps {
  readonly children: ReactNode;
}

export const HeroIntro = ({ children }: HeroIntroProps) => {
  return (
    <section
      className={`${FIRST_SCREEN_BAND}${introPlayClass(useIntroPlay(Route.Home))}`}
    >
      {children}
    </section>
  );
};
