import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { classesOf } from '../../__test__/helpers/classes';
import { HeroText } from '../../copy';
import { HoverLineClass, IntroClass } from '../../motion/settings';
import { HeroHeadline } from '../hero-headline';

const NO_PHRASE = 'I build web products from the database schema to the end.';
const PHRASE_FIRST = 'hover state, then the rest';
const PHRASE_LAST = 'the rest, then hover state';
const WORDS_APART = 'a hover and a state';
const HOVER_LAST = 'a state and a hover';
const SPACED = '  I build   web products to the last hover state.  ';

const headlineOf = (container: HTMLElement): HTMLHeadingElement | null =>
  container.querySelector('h1');

const hoverLinesOf = (container: HTMLElement): ReadonlyArray<Element> =>
  Array.from(container.getElementsByClassName(HoverLineClass.Line));

const allElementsOf = (container: HTMLElement): ReadonlyArray<Element> =>
  Array.from(container.querySelectorAll('*'));

const textWithoutLineOf = (container: HTMLElement): string => {
  const line = hoverLinesOf(container)[0]?.textContent ?? '';
  return (headlineOf(container)?.textContent ?? '').replace(line, '');
};

describe('HeroHeadline (hero R-07)', () => {
  it('is one h1 whose accessible name is the full headline', () => {
    render(<HeroHeadline>{HeroText.Headline}</HeroHeadline>);
    expect(screen.getAllByRole('heading', { level: 1 })).toEqual([
      screen.getByRole('heading', { level: 1, name: HeroText.Headline }),
    ]);
  });

  it('holds the headline once, as text with no copy for a screen reader, and hides the hover line from it', () => {
    const { container } = render(
      <HeroHeadline>{HeroText.Headline}</HeroHeadline>,
    );
    expect(container.getElementsByClassName('sr-only')).toHaveLength(0);
    expect(textWithoutLineOf(container)).toBe(HeroText.Headline);
    expect(hoverLinesOf(container)[0]?.getAttribute('aria-hidden')).toBe(
      'true',
    );
  });

  it('is type-display with balanced lines, in the face of the text with its generated fallback (look-foundation R-10, D6)', () => {
    const { container } = render(
      <HeroHeadline>{HeroText.Headline}</HeroHeadline>,
    );
    expect(classesOf(headlineOf(container))).toEqual([
      'type-display',
      'text-balance',
    ]);
  });

  it('keeps one space between each two words, from a headline with more space', () => {
    const { container } = render(<HeroHeadline>{SPACED}</HeroHeadline>);
    expect(textWithoutLineOf(container)).toBe(
      'I build web products to the last hover state.',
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
  it('the hover line cannot be selected', () => {
    const { container } = render(
      <HeroHeadline>{HeroText.Headline}</HeroHeadline>,
    );
    expect(classesOf(hoverLinesOf(container)[0])).toContain('select-none');
  });

  it('leaves every word selectable: only the hover line is select-none', () => {
    const { container } = render(
      <HeroHeadline>{HeroText.Headline}</HeroHeadline>,
    );
    expect(
      allElementsOf(container).filter((element) =>
        classesOf(element).includes('select-none'),
      ),
    ).toEqual(hoverLinesOf(container));
  });
});

describe('the hover line (hero R-05, R-06)', () => {
  it('holds "hover state", its full stop and then its line in one inline wrapper, so a copy ends at the full stop (look-foundation R-13)', () => {
    const { container } = render(
      <HeroHeadline>{HeroText.Headline}</HeroHeadline>,
    );
    const phrases = container.getElementsByClassName(HoverLineClass.Phrase);
    expect(phrases).toHaveLength(1);
    const phrase = phrases[0];
    expect(classesOf(phrase)).toEqual([HoverLineClass.Phrase]);
    expect(phrase?.textContent).toBe(HeroText.HoverPhrase);
    const wrapper = phrase?.parentElement;
    expect(classesOf(wrapper)).toEqual(['relative', 'whitespace-nowrap']);
    const [first, stop, line] = Array.from(wrapper?.childNodes ?? []);
    expect(first).toBe(phrase);
    expect(stop?.nodeType).toBe(Node.TEXT_NODE);
    expect(stop?.textContent).toBe('.');
    expect(line).toBe(hoverLinesOf(container)[0]);
  });

  it('is a dimension line in a span after the full stop, absolute under the phrase and its stop, with the value of its transition', () => {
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

  it('a headline with no "hover state" has no wrapper and no line, and is one text', () => {
    const { container } = render(<HeroHeadline>{NO_PHRASE}</HeroHeadline>);
    expect(hoverLinesOf(container)).toHaveLength(0);
    expect(
      container.getElementsByClassName(HoverLineClass.Phrase),
    ).toHaveLength(0);
    expect(headlineOf(container)?.children).toHaveLength(0);
    expect(
      screen.getByRole('heading', { level: 1, name: NO_PHRASE }),
    ).toBeTruthy();
  });

  it('a headline that starts with the phrase puts no text before it', () => {
    const { container } = render(<HeroHeadline>{PHRASE_FIRST}</HeroHeadline>);
    expect(headlineOf(container)?.firstChild).toBe(
      container.getElementsByClassName(HoverLineClass.Phrase)[0]?.parentElement,
    );
    expect(textWithoutLineOf(container)).toBe(PHRASE_FIRST);
  });

  it('a headline that ends with the phrase puts no text after it', () => {
    const { container } = render(<HeroHeadline>{PHRASE_LAST}</HeroHeadline>);
    expect(headlineOf(container)?.lastChild).toBe(
      container.getElementsByClassName(HoverLineClass.Phrase)[0]?.parentElement,
    );
    expect(textWithoutLineOf(container)).toBe(PHRASE_LAST);
  });

  it.each([WORDS_APART, HOVER_LAST])(
    'does not take "hover" alone, or "hover" followed by another word: %s',
    (headline) => {
      const { container } = render(<HeroHeadline>{headline}</HeroHeadline>);
      expect(hoverLinesOf(container)).toHaveLength(0);
      expect(textWithoutLineOf(container)).toBe(headline);
    },
  );
});
