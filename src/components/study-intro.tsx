'use client';

import type { ReactNode } from 'react';
import { useIntroPlay } from '../motion/intro-context';
import { IntroClass, introWordsClass } from '../motion/settings';

interface StudyIntroProps {
  readonly route: string;
  readonly wordCount: number;
  readonly children: ReactNode;
}

export const StudyIntro = ({ route, wordCount, children }: StudyIntroProps) => {
  const plays = useIntroPlay(route);
  return (
    <section
      className={`pt-16 pb-8 md:pt-24 md:pb-12 ${introWordsClass(wordCount)}${plays ? ` ${IntroClass.Play}` : ''}`}
    >
      {children}
    </section>
  );
};
