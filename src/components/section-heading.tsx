import { Fragment } from 'react';
import { splitWords } from '../copy';
import { MotionClass } from '../motion/settings';

interface SectionHeadingProps {
  readonly children: string;
}

export const SectionHeading = ({ children }: SectionHeadingProps) => (
  <h2 className="text-title text-balance">
    <span className="sr-only">{children}</span>
    <span aria-hidden="true">
      {splitWords(children).map((word, index) => (
        <Fragment key={`${index}-${word}`}>
          {index === 0 ? null : ' '}
          <span className="inline-block overflow-hidden align-top">
            <span className={`inline-block ${MotionClass.Word}`}>{word}</span>
          </span>
        </Fragment>
      ))}
    </span>
  </h2>
);
