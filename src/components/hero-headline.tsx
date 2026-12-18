import { HeroText, splitWords } from '../copy';
import { HoverLineClass, IntroClass } from '../motion/settings';
import { DimensionLine, LineElement } from './dimension-line';

interface HeroHeadlineProps {
  readonly children: string;
}

const NOT_FOUND = -1;
const TRAILING_PUNCTUATION = /[.,;:!?]+$/;
const WORD_SPACE = ' ';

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

const HeadlineText = ({ children }: HeroHeadlineProps) => {
  const words = splitWords(children);
  const phrase = splitWords(HeroText.HoverPhrase);
  const start = phraseStart(words, phrase);
  if (start === NOT_FOUND) return words.join(WORD_SPACE);
  const end = start + phrase.length;
  const before = words.slice(0, start);
  const after = words.slice(end);
  return (
    <>
      {before.length === 0 ? null : `${before.join(WORD_SPACE)}${WORD_SPACE}`}
      <span className={`${HoverLineClass.Wrap} relative whitespace-nowrap`}>
        {words.slice(start, end).join(WORD_SPACE)}
        <span
          aria-hidden="true"
          className={`${HoverLineClass.Line} ${IntroClass.Line} absolute inset-x-0 top-full -mt-1 pt-1 select-none`}
        >
          <DimensionLine
            element={LineElement.Span}
            value={HeroText.HoverValue}
          />
        </span>
      </span>
      {after.length === 0 ? null : `${WORD_SPACE}${after.join(WORD_SPACE)}`}
    </>
  );
};

export const HeroHeadline = ({ children }: HeroHeadlineProps) => (
  <h1 className="type-display text-balance">
    <HeadlineText>{children}</HeadlineText>
  </h1>
);
