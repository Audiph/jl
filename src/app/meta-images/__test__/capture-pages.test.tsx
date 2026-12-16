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

describe('the share page (launch-meta R-04, look-pages R-08)', () => {
  it('is one marked box of 1200 by 630px on the paper, with the gutter of a laptop', () => {
    const { container } = render(<SharePage />);
    const boxes = markedBoxes(container);
    expect(boxes).toHaveLength(1);
    expect(container.firstElementChild).toBe(boxes[0]);
    expect(classesOf(boxes[0])).toEqual(
      expect.arrayContaining(['w-page', 'h-157.5', 'px-12', 'bg-background']),
    );
  });

  it('shows the headline in type-display, balanced, in the face of the page, then the dimension line "13 words" (look-pages R-08)', () => {
    const { container } = render(<SharePage />);
    const headline = screen.getByRole('heading', { level: 1 });
    expect(headline.textContent).toBe(HeroText.Headline);
    expect(classesOf(headline)).toEqual(['type-display', 'text-balance']);
    expect(classesOf(headline.nextElementSibling)).toEqual(['mt-6']);
    expect(container.textContent).toBe(`${HeroText.Headline}13 words`);
  });

  it('has no intro class and no motion class', () => {
    expect(motionClassesIn(render(<SharePage />).container)).toEqual([]);
  });
});

describe('the icon page (launch-meta R-05, look-pages R-09)', () => {
  it('is one marked box of 180 by 180px on the paper', () => {
    const { container } = render(<IconPage />);
    const boxes = markedBoxes(container);
    expect(boxes).toHaveLength(1);
    expect(container.firstElementChild).toBe(boxes[0]);
    expect(classesOf(boxes[0])).toEqual(
      expect.arrayContaining(['size-45', 'bg-background']),
    );
  });

  it('shows "jl" in type-icon, in the face of the page, in the ink (look-pages R-09)', () => {
    render(<IconPage />);
    const letters = screen.getByRole('heading', { level: 1 });
    expect(letters.textContent).toBe('jl');
    expect(classesOf(letters)).toEqual(['type-icon', 'text-primary']);
  });

  it('has no intro class and no motion class', () => {
    expect(motionClassesIn(render(<IconPage />).container)).toEqual([]);
  });
});
