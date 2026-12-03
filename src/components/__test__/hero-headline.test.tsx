import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { classesOf } from '../../__test__/helpers/classes';
import { wordsByStep } from '../../__test__/helpers/words';
import { HeroText, splitWords } from '../../copy';
import {
  HoverLineClass,
  INTRO_STEP_PREFIX,
  IntroClass,
  introStepClass,
} from '../../motion/settings';
import { HeroHeadline } from '../hero-headline';

const STEP_CLASS = new RegExp(`^${INTRO_STEP_PREFIX}\\d+$`);

const NO_PHRASE = 'I build web products from the database schema to the end.';
const PHRASE_FIRST = 'hover state, then the rest';
const WORDS_APART = 'a hover and a state';

const wordsOf = (container: HTMLElement): ReadonlyArray<Element> =>
  Array.from(container.getElementsByClassName(IntroClass.Word));

const hoverLinesOf = (container: HTMLElement): ReadonlyArray<Element> =>
  Array.from(container.getElementsByClassName(HoverLineClass.Line));

const hiddenPartOf = (container: HTMLElement): Element | undefined =>
  container.querySelector('h1')?.children[1];

const allElementsOf = (container: HTMLElement): ReadonlyArray<Element> =>
  Array.from(container.querySelectorAll('*'));

const visibleTextOf = (container: HTMLElement): string =>
  wordsByStep(container).join(' ');

describe('HeroHeadline (hero R-07, R-08)', () => {
  it('is one h1 whose accessible name is the full headline', () => {
    render(<HeroHeadline>{HeroText.Headline}</HeroHeadline>);
    expect(screen.getAllByRole('heading', { level: 1 })).toEqual([
      screen.getByRole('heading', { level: 1, name: HeroText.Headline }),
    ]);
  });

  it('holds the headline once for a screen reader, and hides the words and the hover line from it', () => {
    const { container } = render(
      <HeroHeadline>{HeroText.Headline}</HeroHeadline>,
    );
    const [fullText, words] = Array.from(
      container.querySelector('h1')?.children ?? [],
    );
    expect(fullText?.textContent).toBe(HeroText.Headline);
    expect(classesOf(fullText)).toContain('sr-only');
    expect(words?.getAttribute('aria-hidden')).toBe('true');
    expect(words?.contains(hoverLinesOf(container)[0] ?? null)).toBe(true);
  });

  it('keeps the display style and the narrow width of the headline, in the headline font stack (hero R-10)', () => {
    const { container } = render(
      <HeroHeadline>{HeroText.Headline}</HeroHeadline>,
    );
    expect(classesOf(container.querySelector('h1'))).toEqual([
      'font-headline',
      'text-display',
      'font-stretch-condensed',
      'text-balance',
    ]);
  });

  it('puts each word in the word mask, with the step of its position', () => {
    const { container } = render(
      <HeroHeadline>{HeroText.Headline}</HeroHeadline>,
    );
    expect(wordsByStep(container)).toEqual(splitWords(HeroText.Headline));
    wordsOf(container).forEach((word) => {
      expect(classesOf(word)).toEqual([
        'inline-block',
        IntroClass.Word,
        expect.stringMatching(STEP_CLASS),
      ]);
      expect(classesOf(word.parentElement)).toEqual(['word-mask']);
    });
  });

  it('keeps one space between each two words', () => {
    const { container } = render(
      <HeroHeadline>{HeroText.Headline}</HeroHeadline>,
    );
    const hidden = hiddenPartOf(container);
    const line = hidden?.getElementsByClassName(HoverLineClass.Line)[0];
    expect(hidden?.textContent?.replace(line?.textContent ?? '', '')).toBe(
      HeroText.Headline,
    );
  });

  it('writes no style attribute', () => {
    const { container } = render(
      <HeroHeadline>{HeroText.Headline}</HeroHeadline>,
    );
    expect(
      allElementsOf(container).filter((element) =>
        element.hasAttribute('style'),
      ),
    ).toEqual([]);
  });
});

describe('a copy of the headline gives its words once (hero R-11)', () => {
  it('the text for a screen reader and the hover line cannot be selected', () => {
    const { container } = render(
      <HeroHeadline>{HeroText.Headline}</HeroHeadline>,
    );
    const [fullText] = Array.from(
      container.querySelector('h1')?.children ?? [],
    );
    const [line] = hoverLinesOf(container);
    expect(classesOf(fullText)).toContain('select-none');
    expect(classesOf(line)).toContain('select-none');
  });

  it('leaves the visible words selectable', () => {
    const { container } = render(
      <HeroHeadline>{HeroText.Headline}</HeroHeadline>,
    );
    expect(
      allElementsOf(container)
        .filter((element) => classesOf(element).includes('select-none'))
        .flatMap((element) =>
          Array.from(element.getElementsByClassName(IntroClass.Word)),
        ),
    ).toEqual([]);
  });
});

describe('the hover line (hero R-05, R-06)', () => {
  it('holds the words "hover state" in one wrapper, so the phrase does not break, and puts the full stop after it with the step of "state"', () => {
    const { container } = render(
      <HeroHeadline>{HeroText.Headline}</HeroHeadline>,
    );
    const phrases = container.getElementsByClassName(HoverLineClass.Phrase);
    expect(phrases).toHaveLength(1);
    const phrase = phrases[0];
    expect(classesOf(phrase)).toEqual([
      HoverLineClass.Phrase,
      'relative',
      'inline-block',
      'align-top',
    ]);
    expect(
      Array.from(phrase?.getElementsByClassName(IntroClass.Word) ?? []).map(
        (word) => word.textContent,
      ),
    ).toEqual(['hover', 'state']);
    expect(classesOf(phrase?.parentElement)).toEqual(['whitespace-nowrap']);
    const stop = phrase?.nextElementSibling;
    expect(classesOf(stop)).toEqual(['word-mask']);
    expect(stop?.textContent).toBe('.');
    expect(classesOf(stop?.firstElementChild)).toContain(introStepClass(12));
  });

  it('is a dimension line in a span after the two masks, absolute, with the value of its transition', () => {
    const { container } = render(
      <HeroHeadline>{HeroText.Headline}</HeroHeadline>,
    );
    const [line] = hoverLinesOf(container);
    expect(classesOf(line)).toEqual([
      HoverLineClass.Line,
      IntroClass.Line,
      'absolute',
      'inset-x-0',
      'top-full',
      'select-none',
    ]);
    expect(line?.parentElement?.lastElementChild).toBe(line);
    expect(line?.firstElementChild?.tagName).toBe('SPAN');
    expect(line?.textContent).toBe(HeroText.HoverValue);
    expect(HeroText.HoverValue).toBe('200ms · ease-out');
  });

  it('is not a link and not in the tab order', () => {
    const { container } = render(
      <HeroHeadline>{HeroText.Headline}</HeroHeadline>,
    );
    const [line] = hoverLinesOf(container);
    expect(line?.closest('a')).toBeNull();
    expect(container.querySelectorAll('a, button')).toHaveLength(0);
    expect(
      allElementsOf(container).filter((element) =>
        element.hasAttribute('tabindex'),
      ),
    ).toEqual([]);
  });

  it('a headline with no "hover state" has no wrapper and no line, and its words and steps are whole', () => {
    const { container } = render(<HeroHeadline>{NO_PHRASE}</HeroHeadline>);
    expect(hoverLinesOf(container)).toHaveLength(0);
    expect(
      container.getElementsByClassName(HoverLineClass.Phrase),
    ).toHaveLength(0);
    expect(visibleTextOf(container)).toBe(NO_PHRASE);
    expect(
      screen.getByRole('heading', { level: 1, name: NO_PHRASE }),
    ).toBeTruthy();
  });

  it('a headline that starts with the phrase puts no space before it, and counts the steps across the wrapper', () => {
    const { container } = render(<HeroHeadline>{PHRASE_FIRST}</HeroHeadline>);
    const hidden = hiddenPartOf(container);
    expect(hidden?.firstElementChild?.firstElementChild).toBe(
      container.getElementsByClassName(HoverLineClass.Phrase)[0],
    );
    expect(visibleTextOf(container)).toBe(PHRASE_FIRST);
    expect(wordsByStep(container)).toEqual(splitWords(PHRASE_FIRST));
  });

  it('does not take "hover" alone, or "hover" followed by another word', () => {
    const { container } = render(<HeroHeadline>{WORDS_APART}</HeroHeadline>);
    expect(hoverLinesOf(container)).toHaveLength(0);
  });
});
