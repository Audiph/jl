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

describe('the share page (launch-meta R-04, index-pages R-12)', () => {
  it('is one marked box of 1200 by 630px on the page colour, with 80px around its text, all of it in type-share', () => {
    const { container } = render(<SharePage />);
    const boxes = markedBoxes(container);
    expect(boxes).toHaveLength(1);
    expect(container.firstElementChild).toBe(boxes[0]);
    expect(classesOf(boxes[0])).toEqual([
      'flex',
      'h-157.5',
      'w-300',
      'flex-col',
      'justify-between',
      'overflow-hidden',
      'bg-background',
      'p-20',
      'type-share',
    ]);
    expect(
      Array.from(boxes[0]?.querySelectorAll('*') ?? [])
        .flatMap((element) => classesOf(element))
        .filter((name) => name.startsWith('type-')),
    ).toEqual([]);
  });

  it('shows the photograph, the name above the role, and then the statement as the h1, and no other text', () => {
    const { container } = render(<SharePage />);
    expect(
      Array.from(container.querySelectorAll('img, p, h1'), (part) => [
        part.tagName,
        part.textContent,
      ]),
    ).toEqual([
      ['IMG', ''],
      ['P', 'Jeff Lagarde'],
      ['P', 'Full stack engineer'],
      ['H1', HeroText.Headline],
    ]);
    expect(container.textContent).toBe(
      `Jeff LagardeFull stack engineer${HeroText.Headline}`,
    );
  });

  it('has the large photograph as a circle of 144px with an inset edge of 3px, 36px before the name', () => {
    const { container } = render(<SharePage />);
    const photograph = container.querySelector('img');
    expect(photograph?.getAttribute('src')).toBe(
      '/_next/static/media/portrait.webp',
    );
    expect(photograph?.getAttribute('alt')).toBe('');
    expect(classesOf(photograph)).toEqual([
      'size-36',
      'rounded-full',
      'outline-3',
      '-outline-offset-3',
      'outline-border',
    ]);
    expect(classesOf(photograph?.parentElement)).toEqual([
      'flex',
      'items-center',
      'gap-9',
    ]);
  });

  it('has the role at weight 400 in the quiet colour, and the statement with no last line of one word', () => {
    render(<SharePage />);
    expect(classesOf(screen.getByText('Full stack engineer'))).toEqual([
      'font-normal',
      'text-muted-foreground',
    ]);
    expect(classesOf(screen.getByRole('heading', { level: 1 }))).toEqual([
      'text-pretty',
    ]);
  });

  it('has no intro class and no motion class', () => {
    expect(motionClassesIn(render(<SharePage />).container)).toEqual([]);
  });
});

describe('the icon page (launch-meta R-05, index-pages R-13)', () => {
  it('is one marked box of 180 by 180px on the page colour, with 20px below the letters to centre them', () => {
    const { container } = render(<IconPage />);
    const boxes = markedBoxes(container);
    expect(boxes).toHaveLength(1);
    expect(container.firstElementChild).toBe(boxes[0]);
    expect(classesOf(boxes[0])).toEqual(
      expect.arrayContaining([
        'size-45',
        'items-center',
        'justify-center',
        'bg-background',
        'pb-5',
      ]),
    );
  });

  it('shows "jl" in type-icon, in the face of the page, in --primary (index-pages R-13)', () => {
    render(<IconPage />);
    const letters = screen.getByRole('heading', { level: 1 });
    expect(letters.textContent).toBe('jl');
    expect(classesOf(letters)).toEqual(['type-icon', 'text-primary']);
  });

  it('has no intro class and no motion class', () => {
    expect(motionClassesIn(render(<IconPage />).container)).toEqual([]);
  });
});
