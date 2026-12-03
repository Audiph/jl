import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { classesOf } from '../../__test__/helpers/classes';
import { MotionClass } from '../../motion/settings';
import { SectionHeading } from '../section-heading';

const LONG_HEADING = 'How I work';

const wordsOf = (container: HTMLElement): ReadonlyArray<Element> =>
  Array.from(container.getElementsByClassName(MotionClass.Word));

describe('SectionHeading (motion-foundation R-12)', () => {
  it('is one h2 whose accessible name is the full text', () => {
    render(<SectionHeading>{LONG_HEADING}</SectionHeading>);
    expect(screen.getAllByRole('heading', { level: 2 })).toEqual([
      screen.getByRole('heading', { level: 2, name: LONG_HEADING }),
    ]);
  });

  it('holds the full text once for a screen reader, and hides the words from it', () => {
    const { container } = render(
      <SectionHeading>{LONG_HEADING}</SectionHeading>,
    );
    const [fullText, words] = Array.from(
      container.querySelector('h2')?.children ?? [],
    );
    expect(fullText?.textContent).toBe(LONG_HEADING);
    expect(classesOf(fullText)).toContain('sr-only');
    expect(words?.getAttribute('aria-hidden')).toBe('true');
    expect(words?.textContent).toBe(LONG_HEADING);
  });

  it('puts each word in the word mask, with space for a descender, and the word as the part that moves (hero R-08)', () => {
    const { container } = render(
      <SectionHeading>{LONG_HEADING}</SectionHeading>,
    );
    const words = wordsOf(container);
    expect(words.map((word) => word.textContent)).toEqual(['How', 'I', 'work']);
    words.forEach((word) => {
      expect(classesOf(word)).toContain('inline-block');
      expect(classesOf(word.parentElement)).toEqual(['word-mask']);
    });
  });

  it('a copy of the heading gives its words once: the text for a screen reader cannot be selected (hero R-11)', () => {
    const { container } = render(
      <SectionHeading>{LONG_HEADING}</SectionHeading>,
    );
    const [fullText, words] = Array.from(
      container.querySelector('h2')?.children ?? [],
    );
    expect(classesOf(fullText)).toContain('select-none');
    expect(classesOf(words)).not.toContain('select-none');
  });

  it('writes no style, thus the heading is final with no script (motion-foundation R-11)', () => {
    const { container } = render(<SectionHeading>Work</SectionHeading>);
    expect(
      Array.from(container.querySelectorAll('*')).filter((element) =>
        element.hasAttribute('style'),
      ),
    ).toEqual([]);
  });
});
