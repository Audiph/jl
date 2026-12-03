'use client';

import type { ReactNode } from 'react';
import { IntroContext, useIntroFlag } from './intro-context';
import { MotionContext } from './motion-context';
import { useMotionFoundation } from './use-motion-foundation';

interface MotionProviderProps {
  readonly children: ReactNode;
}

export const MotionProvider = ({ children }: MotionProviderProps) => (
  <IntroContext value={useIntroFlag()}>
    <MotionContext value={useMotionFoundation()}>{children}</MotionContext>
  </IntroContext>
);
