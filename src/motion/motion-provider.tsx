'use client';

import type { ReactNode } from 'react';
import { MotionContext } from './motion-context';
import { useMotionFoundation } from './use-motion-foundation';

interface MotionProviderProps {
  readonly children: ReactNode;
}

export const MotionProvider = ({ children }: MotionProviderProps) => (
  <MotionContext value={useMotionFoundation()}>{children}</MotionContext>
);
