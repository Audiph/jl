import { Fragment } from 'react';
import { HeroText, splitWords } from '../copy';
import { HoverLineClass, IntroClass, introStepClass } from '../motion/settings';
import { DimensionLine, LineElement } from './dimension-line';

interface HeroHeadlineProps {
  readonly children: string;
}

interface MaskedWordProps {
  readonly word: string;
  readonly position: number;
}

const NOT_FOUND = -1;
const TRAILING_PUNCTUATION = /[.,;:!?]+$/;

const bareWord = (word: string): string =>
  word.replace(TRAILING_PUNCTUATION, '');

const phraseStart = (
  words: ReadonlyArray<string>,
  phrase: ReadonlyArray<string>,
): number =>
  words.findIndex((_word, start) =>
    phrase.every(
      (phraseWord, offset) =>
        bareWord(words[start + offset] ?? '') === phraseWord,
    ),
  );

const MaskedWord = ({ word, position }: MaskedWordProps) => (
  <span className="word-mask">
    <span
      className={`inline-block ${IntroClass.Word} ${introStepClass(position)}`}
    >
      {word}
    </span>
  </span>
);

const maskedWords = (
  words: ReadonlyArray<string>,
  firstPosition: number,
  spaceBefore: boolean,
) =>
  words.map((word, offset) => (
    <Fragment key={`${firstPosition + offset}-${word}`}>
      {offset > 0 || spaceBefore ? ' ' : null}
      <MaskedWord word={word} position={firstPosition + offset} />
    </Fragment>
  ));

const HeadlineWords = ({ children }: HeroHeadlineProps) => {
  const words = splitWords(children);
  const phrase = splitWords(HeroText.HoverPhrase);
  const start = phraseStart(words, phrase);
  if (start === NOT_FOUND) return maskedWords(words, 0, false);
  const end = start + phrase.length;
  const lastWord = words[end - 1] ?? '';
  const punctuation = lastWord.slice(bareWord(lastWord).length);
  return (
    <>
      {maskedWords(words.slice(0, start), 0, false)}
      {start > 0 ? ' ' : null}
      <span className="whitespace-nowrap">
        <span
          className={`${HoverLineClass.Phrase} relative inline-block align-top`}
        >
          {maskedWords(
            [...words.slice(start, end - 1), bareWord(lastWord)],
            start,
            false,
          )}
          <span
            className={`${HoverLineClass.Line} ${IntroClass.Line} absolute inset-x-0 top-full select-none`}
          >
            <DimensionLine
              element={LineElement.Span}
              value={HeroText.HoverValue}
            />
          </span>
        </span>
        {punctuation === '' ? null : (
          <MaskedWord word={punctuation} position={end - 1} />
        )}
      </span>
      {maskedWords(words.slice(end), end, true)}
    </>
  );
};

export const HEADLINE_TYPE =
  'font-headline text-display font-stretch-condensed';

export const HeroHeadline = ({ children }: HeroHeadlineProps) => (
  <h1 className={`${HEADLINE_TYPE} text-balance`}>
    <span className="sr-only select-none">{children}</span>
    <span aria-hidden="true">
      <HeadlineWords>{children}</HeadlineWords>
    </span>
  </h1>
);
