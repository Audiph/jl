'use client';

import { type ReactNode, useEffect, useState } from 'react';
import { useIntro } from '../motion/intro-context';
import { IntroClass } from '../motion/settings';

interface HeroIntroProps {
  readonly children: ReactNode;
}

export const HeroIntro = ({ children }: HeroIntroProps) => {
  const { played, markPlayed } = useIntro();
  const [plays] = useState(!played);

  useEffect(() => {
    if (plays) markPlayed();
  }, [plays, markPlayed]);

  return (
    <section
      className={`-mt-header flex min-h-svh flex-col justify-center pt-header${plays ? ` ${IntroClass.Play}` : ''}`}
    >
      {children}
    </section>
  );
};
