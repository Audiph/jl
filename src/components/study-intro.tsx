'use client';

import type { ReactNode } from 'react';
import { useIntroPlay } from '../motion/intro-context';
import type { IntroRoute } from '../routes';
import { introPlayClass } from '../motion/settings';

interface StudyIntroProps {
  readonly route: IntroRoute;
  readonly children: ReactNode;
}

export const StudyIntro = ({ route, children }: StudyIntroProps) => {
  return (
    <section
      className={`pt-16 pb-8 md:pt-24 md:pb-12${introPlayClass(useIntroPlay(route))}`}
    >
      {children}
    </section>
  );
};
