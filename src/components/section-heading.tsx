export enum HeadingLevel {
  Page = 'h1',
  Section = 'h2',
  Entry = 'h3',
}

const SIZE_OF_LEVEL: Readonly<Record<HeadingLevel, string>> = {
  [HeadingLevel.Page]: 'type-title',
  [HeadingLevel.Section]: 'type-title',
  [HeadingLevel.Entry]: 'type-heading',
};

interface SectionHeadingProps {
  readonly children: string;
  readonly level?: HeadingLevel;
  readonly id?: string;
}

export const SectionHeading = ({
  children,
  level: Heading = HeadingLevel.Section,
  id,
}: SectionHeadingProps) => (
  <Heading id={id} className={`${SIZE_OF_LEVEL[Heading]} text-balance`}>
    {children}
  </Heading>
);
