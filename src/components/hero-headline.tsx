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
  const lastWord = words[end - 1] ?? '';
  const punctuation = lastWord.slice(bareWord(lastWord).length);
  const before = words.slice(0, start);
  const after = words.slice(end);
  return (
    <>
      {before.length === 0 ? null : `${before.join(WORD_SPACE)}${WORD_SPACE}`}
      <span className="whitespace-nowrap">
        <span
          className={`${HoverLineClass.Phrase} relative inline-block align-top`}
        >
          {[...words.slice(start, end - 1), bareWord(lastWord)].join(
            WORD_SPACE,
          )}
          <span
            aria-hidden="true"
            className={`${HoverLineClass.Line} ${IntroClass.Line} absolute inset-x-0 top-full select-none`}
          >
            <DimensionLine
              element={LineElement.Span}
              value={HeroText.HoverValue}
            />
          </span>
        </span>
        {punctuation}
      </span>
      {after.length === 0 ? null : `${WORD_SPACE}${after.join(WORD_SPACE)}`}
    </>
  );
};

export const HEADLINE_TYPE =
  'font-headline text-display font-stretch-condensed';

export const HeroHeadline = ({ children }: HeroHeadlineProps) => (
  <h1 className={`${HEADLINE_TYPE} text-balance`}>
    <HeadlineText>{children}</HeadlineText>
  </h1>
);
