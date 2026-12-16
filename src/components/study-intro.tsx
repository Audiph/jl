'use client';

import type { ReactNode } from 'react';
import { useIntroPlay } from '../motion/intro-context';
import type { IntroRoute } from '../routes';
import { introPlayClass } from '../motion/settings';
import { FIRST_SCREEN_BAND } from './section-band';

interface StudyIntroProps {
  readonly route: IntroRoute;
  readonly children: ReactNode;
}

export const StudyIntro = ({ route, children }: StudyIntroProps) => {
  return (
    <section
      className={`${FIRST_SCREEN_BAND}${introPlayClass(useIntroPlay(route))}`}
    >
      {children}
    </section>
  );
};
