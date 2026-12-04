'use client';

import { type ReactNode, useRef } from 'react';
import type { EntranceForm } from '../motion/settings';
import { useEntrance } from '../motion/use-entrance';
import type { SectionId } from '../routes';

export enum EntranceElement {
  Section = 'section',
  ListItem = 'li',
}

interface EntranceProps {
  readonly form: EntranceForm;
  readonly element: EntranceElement;
  readonly id?: SectionId;
  readonly className?: string;
  readonly children: ReactNode;
}

export const Entrance = ({
  form,
  element,
  id,
  className,
  children,
}: EntranceProps) => {
  const sectionRef = useRef<HTMLElement>(null);
  const itemRef = useRef<HTMLLIElement>(null);
  useEntrance(element === EntranceElement.Section ? sectionRef : itemRef, form);
  return element === EntranceElement.Section ? (
    <section
      ref={sectionRef}
      id={id}
      className={className}
      data-entrance={form}
    >
      {children}
    </section>
  ) : (
    <li ref={itemRef} id={id} className={className} data-entrance={form}>
      {children}
    </li>
  );
};
