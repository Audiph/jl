'use client';

import type { ReactNode } from 'react';
import { IntroContext, useIntroFlag } from './intro-context';

interface MotionProviderProps {
  readonly children: ReactNode;
}

export const MotionProvider = ({ children }: MotionProviderProps) => (
  <IntroContext value={useIntroFlag()}>{children}</IntroContext>
);
