'use client';

import { type ReactNode, useRef } from 'react';
import { ENTRANCE_ATTRIBUTE, type EntranceForm } from '../motion/settings';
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
  readonly children: ReactNode;
}

export const Entrance = ({ form, element, id, children }: EntranceProps) => {
  const sectionRef = useRef<HTMLElement>(null);
  const itemRef = useRef<HTMLLIElement>(null);
  useEntrance(element === EntranceElement.Section ? sectionRef : itemRef, form);
  return element === EntranceElement.Section ? (
    <section ref={sectionRef} id={id} {...{ [ENTRANCE_ATTRIBUTE]: form }}>
      {children}
    </section>
  ) : (
    <li ref={itemRef} id={id} {...{ [ENTRANCE_ATTRIBUTE]: form }}>
      {children}
    </li>
  );
};
