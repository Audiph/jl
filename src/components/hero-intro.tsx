'use client';

import type { ReactNode } from 'react';
import { useIntroPlay } from '../motion/intro-context';
import { introPlayClass } from '../motion/settings';
import { Route } from '../routes';

interface HeroIntroProps {
  readonly children: ReactNode;
}

export const HeroIntro = ({ children }: HeroIntroProps) => {
  return (
    <section
      className={`pt-24 pb-20 md:pb-28 lg:pt-32 lg:pb-36${introPlayClass(useIntroPlay(Route.Home))}`}
    >
      {children}
    </section>
  );
};
