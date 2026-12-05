import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { classesOf } from '../../__test__/helpers/classes';
import { wordsByStep } from '../../__test__/helpers/words';
import { IntroClass, MotionClass } from '../../motion/settings';
import { HeadingLevel, SectionHeading } from '../section-heading';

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

describe('SectionHeading as the title of a work entry (work R-01, R-02)', () => {
  it('is an h2 in the title step by default, as each section heading of today', () => {
    const { container } = render(<SectionHeading>Work</SectionHeading>);
    expect(classesOf(container.querySelector('h2'))).toContain('text-title');
    expect(
      Array.from(container.querySelectorAll('*')).filter(
        (element) => element.id !== '',
      ),
    ).toEqual([]);
  });

  it('is an h3 in the heading step at the entry level, with the same words', () => {
    const { container } = render(
      <SectionHeading level={HeadingLevel.Entry}>
        {LONG_HEADING}
      </SectionHeading>,
    );
    const heading = screen.getByRole('heading', {
      level: 3,
      name: LONG_HEADING,
    });
    expect(classesOf(heading)).toEqual(['text-heading', 'text-balance']);
    expect(container.querySelector('h2')).toBeNull();
    expect(wordsOf(container).map((word) => word.textContent)).toEqual([
      'How',
      'I',
      'work',
    ]);
  });

  it('puts the id on the full text for a screen reader, for the name of a link', () => {
    render(
      <SectionHeading level={HeadingLevel.Entry} id="work-ravel-title">
        {LONG_HEADING}
      </SectionHeading>,
    );
    const full = document.getElementById('work-ravel-title');
    expect(full?.textContent).toBe(LONG_HEADING);
    expect(classesOf(full)).toContain('sr-only');
  });
});

describe('SectionHeading as the title of a study (studies R-03, R-07)', () => {
  it('is the one h1 in the title step, named by the full text', () => {
    render(
      <SectionHeading level={HeadingLevel.Page}>{LONG_HEADING}</SectionHeading>,
    );
    const heading = screen.getByRole('heading', {
      level: 1,
      name: LONG_HEADING,
    });
    expect(classesOf(heading)).toEqual(['text-title', 'text-balance']);
    expect(heading.querySelector('.sr-only')?.textContent).toBe(LONG_HEADING);
  });

  it('gives each word the intro classes and its step, and no class of GSAP', () => {
    const { container } = render(
      <SectionHeading level={HeadingLevel.Page}>{LONG_HEADING}</SectionHeading>,
    );
    expect(wordsByStep(container)).toEqual(['How', 'I', 'work']);
    expect(
      Array.from(container.getElementsByClassName(IntroClass.Word)).map(
        (word) => classesOf(word),
      ),
    ).toEqual([
      ['inline-block', 'intro-word', 'intro-step-0'],
      ['inline-block', 'intro-word', 'intro-step-1'],
      ['inline-block', 'intro-word', 'intro-step-2'],
    ]);
    expect(wordsOf(container)).toEqual([]);
  });

  it('the h2 and the h3 keep the class of GSAP and no intro class', () => {
    const { container } = render(
      <>
        <SectionHeading>{LONG_HEADING}</SectionHeading>
        <SectionHeading level={HeadingLevel.Entry}>
          {LONG_HEADING}
        </SectionHeading>
      </>,
    );
    expect(wordsOf(container)).toHaveLength(6);
    expect(container.getElementsByClassName(IntroClass.Word)).toHaveLength(0);
  });
});
