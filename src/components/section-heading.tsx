import { Fragment } from 'react';
import { splitWords } from '../copy';
import { MotionClass } from '../motion/settings';

export enum HeadingLevel {
  Section = 'h2',
  Entry = 'h3',
}

const SIZE_OF_LEVEL: Readonly<Record<HeadingLevel, string>> = {
  [HeadingLevel.Section]: 'text-title',
  [HeadingLevel.Entry]: 'text-heading',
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
  <Heading className={`${SIZE_OF_LEVEL[Heading]} text-balance`}>
    <span id={id} className="sr-only select-none">
      {children}
    </span>
    <span aria-hidden="true">
      {splitWords(children).map((word, index) => (
        <Fragment key={`${index}-${word}`}>
          {index === 0 ? null : ' '}
          <span className="word-mask">
            <span className={`inline-block ${MotionClass.Word}`}>{word}</span>
          </span>
        </Fragment>
      ))}
    </span>
  </Heading>
);
