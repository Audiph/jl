export enum HeadingLevel {
  Page = 'h1',
  Section = 'h2',
}

interface SectionHeadingProps {
  readonly children: string;
  readonly level?: HeadingLevel;
}

export const SectionHeading = ({
  children,
  level: Heading = HeadingLevel.Section,
}: SectionHeadingProps) => (
  <Heading className="type-title text-balance">{children}</Heading>
);
