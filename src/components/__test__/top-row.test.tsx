import { render, screen, within } from '@testing-library/react';
import { usePathname } from 'next/navigation';
import { describe, expect, it, vi } from 'vitest';
import { classesOf } from '../../__test__/helpers/classes';
import { currentLinkTexts } from '../../__test__/helpers/links';
import { StudySlug } from '../../content/studies';
import { LinkLabel } from '../../copy';
import { Route, studyRoute } from '../../routes';
import { TopRow } from '../top-row';

vi.mock('next/navigation', () => ({ usePathname: vi.fn() }));

const renderOn = (pathname: string): HTMLElement => {
  vi.mocked(usePathname).mockReturnValue(pathname);
  render(<TopRow />);
  return screen.getByRole('navigation', { name: 'Main' });
};

const currentLinksOn = (pathname: string): ReadonlyArray<string | null> =>
  currentLinkTexts(within(renderOn(pathname)).getAllByRole('link'));

describe('TopRow (index-foundation R-07, R-08, R-14, index-lab R-01)', () => {
  it('has a navigation named Main with the links Work, Lab and Résumé, 20px apart, after the block of the name', () => {
    const navigation = renderOn(Route.Home);
    expect(
      within(navigation)
        .getAllByRole('link')
        .map((link) => [link.textContent, link.getAttribute('href')]),
    ).toEqual([
      [LinkLabel.Work, Route.Work],
      [LinkLabel.Lab, Route.Lab],
      [LinkLabel.Resume, Route.Resume],
    ]);
    expect(classesOf(navigation.querySelector('ul'))).toEqual([
      'flex',
      'gap-5',
    ]);
    expect(
      navigation.previousElementSibling?.contains(
        screen.getByRole('heading', { level: 1 }),
      ),
    ).toBe(true);
  });

  it('has "Lab" as the link to /#lab', () => {
    const navigation = renderOn(Route.Home);
    expect(
      within(navigation)
        .getByRole('link', { name: 'Lab' })
        .getAttribute('href'),
    ).toBe('/#lab');
  });

  it.each([
    [Route.Home, []],
    [Route.Resume, [LinkLabel.Resume]],
    [studyRoute(StudySlug.Ravel), []],
  ])('on %s the current links are %j', (pathname, current) => {
    expect(currentLinksOn(pathname)).toEqual(current);
  });

  it('is two lines 16px apart below xs, and from xs one line that can still wrap', () => {
    const row = renderOn(Route.Home).parentElement;
    expect(classesOf(row)).toEqual(
      expect.arrayContaining([
        'flex-col',
        'items-start',
        'gap-x-3',
        'gap-y-4',
        'xs:flex-row',
        'xs:flex-wrap',
        'xs:items-center',
        'xs:justify-between',
      ]),
    );
  });

  it('has 48px above it, 96px from sm and nothing in a print, where the navigation does not show (R-13)', () => {
    const navigation = renderOn(Route.Home);
    expect(classesOf(navigation.parentElement)).toEqual(
      expect.arrayContaining(['pt-12', 'sm:pt-24', 'print:pt-0']),
    );
    expect(classesOf(navigation)).toEqual(['print:hidden']);
  });
});

describe('the photograph of the top row (index-foundation, the top row)', () => {
  it.each([Route.Home, Route.Resume])(
    'on %s it is the small file at 40px, round, with an edge in --border and an empty alt, a plain img that loads at once (index-home D3)',
    (pathname) => {
      const image = renderOn(pathname).parentElement?.querySelector('img');
      expect(image?.getAttribute('src')).toMatch(/portrait-small\.webp$/);
      expect([
        image?.getAttribute('width'),
        image?.getAttribute('height'),
        image?.getAttribute('alt'),
        image?.getAttribute('loading'),
      ]).toEqual(['120', '120', '', null]);
      expect(classesOf(image)).toEqual([
        'size-10',
        'rounded-full',
        'outline-1',
        '-outline-offset-1',
        'outline-border',
      ]);
    },
  );
});
