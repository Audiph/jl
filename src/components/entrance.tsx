'use client';

import { type ReactNode, useRef } from 'react';
import { useEntrance } from '../motion/use-entrance';
import type { SectionId } from '../routes';

interface EntranceProps {
  readonly id: SectionId;
  readonly children: ReactNode;
}

export const Entrance = ({ id, children }: EntranceProps) => {
  const ref = useRef<HTMLElement>(null);
  useEntrance(ref);
  return (
    <section ref={ref} id={id} className="pt-16 md:pt-24">
      {children}
    </section>
  );
};
