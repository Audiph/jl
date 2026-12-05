import { Fragment } from 'react';
import { splitWords } from '../copy';
import { IntroClass, introStepClass, MotionClass } from '../motion/settings';

export enum HeadingLevel {
  Page = 'h1',
  Section = 'h2',
  Entry = 'h3',
}

const SIZE_OF_LEVEL: Readonly<Record<HeadingLevel, string>> = {
  [HeadingLevel.Page]: 'text-title',
  [HeadingLevel.Section]: 'text-title',
  [HeadingLevel.Entry]: 'text-heading',
};

const wordClass = (level: HeadingLevel, position: number): string =>
  level === HeadingLevel.Page
    ? `${IntroClass.Word} ${introStepClass(position)}`
    : MotionClass.Word;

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
            <span className={`inline-block ${wordClass(Heading, index)}`}>
              {word}
            </span>
          </span>
        </Fragment>
      ))}
    </span>
  </Heading>
);
