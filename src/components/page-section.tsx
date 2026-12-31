import type { ReactNode } from 'react';
import { FOCUS_TARGET_CLASS, FOCUS_TARGET_TAB_INDEX } from '../focus';
import { type SectionId, sectionHeadingId } from '../routes';
import { Column } from './column';

export enum SectionGap {
  Section = 'mt-14 sm:mt-18 print:mt-8',
  Part = 'mt-8 sm:mt-10 print:mt-6',
}

interface PageSectionProps {
  readonly heading: string;
  readonly children: ReactNode;
  readonly id?: SectionId;
  readonly gap?: SectionGap;
  readonly isScreenOnly?: boolean;
}

export const PageSection = ({
  heading,
  children,
  id,
  gap = SectionGap.Section,
  isScreenOnly = false,
}: PageSectionProps) => {
  const sectionClass = isScreenOnly ? `${gap} print:hidden` : gap;
  const headingId = id === undefined ? undefined : sectionHeadingId(id);
  const content = (
    <Column>
      <h2 id={headingId} className="mb-4 font-medium print:break-after-avoid">
        {heading}
      </h2>
      <div className="text-muted-foreground">{children}</div>
    </Column>
  );
  return id === undefined ? (
    <section className={sectionClass}>{content}</section>
  ) : (
    <section
      id={id}
      aria-labelledby={headingId}
      tabIndex={FOCUS_TARGET_TAB_INDEX}
      className={`${sectionClass} ${FOCUS_TARGET_CLASS}`}
    >
      {content}
    </section>
  );
};
