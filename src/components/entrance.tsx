'use client';

import { type ReactNode, useRef } from 'react';
import {
  ENTRANCE_ATTRIBUTE,
  EntranceElement,
  EntranceForm,
} from '../motion/settings';
import { useEntrance } from '../motion/use-entrance';
import type { SectionId } from '../routes';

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
    <section
      ref={sectionRef}
      id={id}
      className={
        form === EntranceForm.Section
          ? 'border-t border-border py-8 md:py-12'
          : undefined
      }
      {...{ [ENTRANCE_ATTRIBUTE]: form }}
    >
      {children}
    </section>
  ) : (
    <li ref={itemRef} id={id} {...{ [ENTRANCE_ATTRIBUTE]: form }}>
      {children}
    </li>
  );
};
