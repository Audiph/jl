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
      className={`-mt-header flex min-h-svh flex-col justify-center pt-header${introPlayClass(useIntroPlay(Route.Home))}`}
    >
      {children}
    </section>
  );
};
