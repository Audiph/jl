'use client';

import type { MouseEvent, ReactNode } from 'react';
import { isModifiedClick, scrollAndFocus } from '../focus';
import { MAIN_ID } from '../routes';

interface SkipLinkProps {
  readonly children: ReactNode;
}

const skipToMain = (event: MouseEvent<HTMLAnchorElement>): void => {
  if (isModifiedClick(event)) return;
  event.preventDefault();
  scrollAndFocus(MAIN_ID);
};

export const SkipLink = ({ children }: SkipLinkProps) => (
  <a
    href={`#${MAIN_ID}`}
    onClick={skipToMain}
    className="absolute top-1 inline-flex min-h-11 -translate-y-20 items-center rounded-link focus:translate-y-0 print:hidden"
  >
    {children}
  </a>
);
