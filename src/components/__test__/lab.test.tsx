import { render, screen, within } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  childClassesOf,
  classesOf,
  classesOfAll,
} from '../../__test__/helpers/classes';
import { styleAttributesOf } from '../../__test__/helpers/images';
import { Lab } from '../lab';

const CAPTIONS: ReadonlyArray<ReadonlyArray<string>> = [
  [
    'One storefront, a theme for each brand',
    'The highlight of the control is one clip-path that moves.',
    'clip-path · 250ms',
  ],
  [
    'A check-in made as a hold',
    'Hold the button. Release it early and it returns.',
    'hold · 1.2s linear',
  ],
  [
    'A queue that is still there after a restart',
    'The label changes in place, and the queue returns in sequence.',
    '200ms · ease-out',
  ],
];

const BRAND_COUNT = 3;
const PLAYER_BUTTON_COUNT = 2;

const PIECE_WORDS: ReadonlyArray<string> = [
  'Three small pieces, one for each project above. I made them for this page, and they all work.',
  'Brand theme',
  'Mono',
  'Warm',
  'Bold',
  'Wool coat',
  '£120.00',
  'Add to bag',
  'Farm visit',
  '2 adults · Sat 10:00',
  'Not checked in',
  'Hold to check in',
  'Night bus',
  'Radio · General',
  'live',
  'Paper lanterns',
  'Low tide',
  'Second floor',
  'Restart the bot',
];

describe('the Lab (index-lab R-03, R-04, R-19, R-32)', () => {
  it('has three boxes, each with its piece and a caption of a title, a line and a value', () => {
    render(<Lab />);
    expect(
      screen
        .getAllByRole('figure')
        .map((box) =>
          Array.from(
            box.querySelectorAll('figcaption p'),
            (part) => part.textContent,
          ),
        ),
    ).toEqual(CAPTIONS);
    const [brand, checkIn, queue] = screen.getAllByRole('figure');
    expect(within(brand as HTMLElement).getAllByRole('radio')).toHaveLength(
      BRAND_COUNT,
    );
    expect(within(checkIn as HTMLElement).getAllByRole('button')).toHaveLength(
      1,
    );
    expect(within(queue as HTMLElement).getAllByRole('button')).toHaveLength(
      PLAYER_BUTTON_COUNT,
    );
  });

  it('has no heading of its own, and no title of a box is one', () => {
    render(<Lab />);
    expect(screen.queryAllByRole('heading')).toEqual([]);
  });

  it('has all its words in the HTML of the server, with no style', () => {
    const html = renderToStaticMarkup(<Lab />);
    const text =
      new DOMParser().parseFromString(html, 'text/html').body.textContent ?? '';
    expect(PIECE_WORDS.filter((words) => !text.includes(words))).toEqual([]);
    expect(styleAttributesOf(html)).toEqual([]);
  });

  it('puts the boxes 16px apart, 16px below the body, and each value on the title line from 560px', () => {
    const { container } = render(<Lab />);
    expect(classesOf(container.querySelector('p'))).toEqual([
      'mb-4',
      'max-w-measure',
      'text-pretty',
    ]);
    expect(classesOf(container.lastElementChild)).toContain('gap-4');
    const [box] = screen.getAllByRole('figure');
    expect(childClassesOf(box)[0]).toEqual(
      expect.arrayContaining([
        'min-h-66',
        'bg-card',
        'px-4',
        'py-7',
        'sm:px-5',
      ]),
    );
    expect(childClassesOf(box)[1]).toEqual(
      expect.arrayContaining([
        'flex-col',
        'sm:flex-row',
        'sm:justify-between',
        'px-4',
        'py-3',
      ]),
    );
    expect(
      classesOfAll(container, 'figcaption > p').filter((classes) =>
        classes.includes('type-value'),
      ),
    ).toHaveLength(CAPTIONS.length);
  });
});
