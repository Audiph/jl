import type { ReactNode } from 'react';
import { FOCUS_TARGET_CLASS, FOCUS_TARGET_TAB_INDEX } from '../focus';
import { type SectionId, sectionHeadingId } from '../routes';
import { Column } from './column';

interface PageSectionProps {
  readonly heading: string;
  readonly children: ReactNode;
  readonly id?: SectionId;
}

const SECTION_GAP = 'mt-14 sm:mt-18';

export const PageSection = ({ heading, children, id }: PageSectionProps) => {
  const headingId = id === undefined ? undefined : sectionHeadingId(id);
  const content = (
    <Column>
      <h2 id={headingId} className="mb-4 font-medium">
        {heading}
      </h2>
      <div className="text-muted-foreground">{children}</div>
    </Column>
  );
  return id === undefined ? (
    <section className={SECTION_GAP}>{content}</section>
  ) : (
    <section
      id={id}
      aria-labelledby={headingId}
      tabIndex={FOCUS_TARGET_TAB_INDEX}
      className={`${SECTION_GAP} ${FOCUS_TARGET_CLASS}`}
    >
      {content}
    </section>
  );
};
