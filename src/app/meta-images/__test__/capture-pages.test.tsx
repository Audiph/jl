import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { classesOf } from '../../../__test__/helpers/classes';
import { HeroText } from '../../../copy';
import { META_IMAGE_ATTRIBUTE } from '../../../meta-images';
import IconPage from '../icon/page.meta';
import SharePage from '../share/page.meta';

const MOTION_CLASS = /^(motion|intro)-/;

const markedBoxes = (container: HTMLElement): ReadonlyArray<Element> =>
  Array.from(container.querySelectorAll('*')).filter((element) =>
    element.hasAttribute(META_IMAGE_ATTRIBUTE),
  );

const motionClassesIn = (container: HTMLElement): ReadonlyArray<string> =>
  Array.from(container.querySelectorAll('*'))
    .flatMap((element) => classesOf(element))
    .filter((name) => MOTION_CLASS.test(name));

describe('the share page (launch-meta R-04)', () => {
  it('is one marked box of 1200 by 630px on the paper, with the gutter of a laptop', () => {
    const { container } = render(<SharePage />);
    const boxes = markedBoxes(container);
    expect(boxes).toHaveLength(1);
    expect(container.firstElementChild).toBe(boxes[0]);
    expect(classesOf(boxes[0])).toEqual(
      expect.arrayContaining(['w-page', 'h-157.5', 'px-12', 'bg-background']),
    );
  });

  it('shows the headline in the face of the h1, then the dimension line "13 words"', () => {
    const { container } = render(<SharePage />);
    const headline = screen.getByRole('heading', { level: 1 });
    expect(headline.textContent).toBe(HeroText.Headline);
    expect(classesOf(headline)).toEqual([
      'font-headline',
      'text-display',
      'font-stretch-condensed',
      'text-balance',
    ]);
    expect(container.textContent).toBe(`${HeroText.Headline}13 words`);
  });

  it('has no intro class and no motion class', () => {
    expect(motionClassesIn(render(<SharePage />).container)).toEqual([]);
  });
});

describe('the icon page (launch-meta R-05)', () => {
  it('is one marked box of 180 by 180px on the paper', () => {
    const { container } = render(<IconPage />);
    const boxes = markedBoxes(container);
    expect(boxes).toHaveLength(1);
    expect(container.firstElementChild).toBe(boxes[0]);
    expect(classesOf(boxes[0])).toEqual(
      expect.arrayContaining(['size-45', 'bg-background']),
    );
  });

  it('shows "jl" in the face of the headline, in the ink, at the size of the icon', () => {
    render(<IconPage />);
    const letters = screen.getByRole('heading', { level: 1 });
    expect(letters.textContent).toBe('jl');
    expect(classesOf(letters)).toEqual([
      'font-headline',
      'text-icon',
      'font-stretch-condensed',
      'text-primary',
    ]);
  });

  it('has no intro class and no motion class', () => {
    expect(motionClassesIn(render(<IconPage />).container)).toEqual([]);
  });
});
