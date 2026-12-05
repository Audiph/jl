'use client';

import type { ReactNode } from 'react';
import { useIntroPlay } from '../motion/intro-context';
import { IntroClass } from '../motion/settings';
import { Route } from '../routes';

interface HeroIntroProps {
  readonly children: ReactNode;
}

export const HeroIntro = ({ children }: HeroIntroProps) => {
  const plays = useIntroPlay(Route.Home);
  return (
    <section
      className={`-mt-header flex min-h-svh flex-col justify-center pt-header${plays ? ` ${IntroClass.Play}` : ''}`}
    >
      {children}
    </section>
  );
};
