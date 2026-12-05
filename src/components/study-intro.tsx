'use client';

import type { ReactNode } from 'react';
import { useIntroPlay } from '../motion/intro-context';
import type { IntroRoute } from '../routes';
import { introPlayClass, introWordsClass } from '../motion/settings';

interface StudyIntroProps {
  readonly route: IntroRoute;
  readonly wordCount: number;
  readonly children: ReactNode;
}

export const StudyIntro = ({ route, wordCount, children }: StudyIntroProps) => {
  return (
    <section
      className={`pt-16 pb-8 md:pt-24 md:pb-12 ${introWordsClass(wordCount)}${introPlayClass(useIntroPlay(route))}`}
    >
      {children}
    </section>
  );
};
