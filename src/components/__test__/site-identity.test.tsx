import { render, screen } from '@testing-library/react';
import { usePathname } from 'next/navigation';
import { describe, expect, it, vi } from 'vitest';
import { classesOf } from '../../__test__/helpers/classes';
import { ExportImages } from '../../__test__/helpers/images';
import { PROFILE } from '../../content/profile';
import { StudySlug } from '../../content/studies';
import { ResumeText } from '../../copy';
import { Route, studyRoute } from '../../routes';
import { SiteIdentity } from '../site-identity';

vi.mock('next/navigation', () => ({ usePathname: vi.fn() }));

const UNKNOWN_ADDRESS = '/not-a-page';
const LINK_NAME = 'Jeff Lagarde Full stack engineer';
const OTHER_PAGES: ReadonlyArray<string> = [
  Route.Resume,
  studyRoute(StudySlug.Ravel),
  UNKNOWN_ADDRESS,
];

const renderOn = (pathname: string): HTMLElement => {
  vi.mocked(usePathname).mockReturnValue(pathname);
  return render(<SiteIdentity name={PROFILE.name} role={ResumeText.Role} />, {
    wrapper: ExportImages,
  }).container;
};

describe('SiteIdentity on / (index-foundation R-06, I-07)', () => {
  it('has the name as the h1 at weight 500, the role below it in the quiet colour, and no link', () => {
    renderOn(Route.Home);
    const heading = screen.getByRole('heading', { level: 1 });
    expect(heading.textContent).toBe(PROFILE.name);
    expect(classesOf(heading)).toEqual(['font-medium']);
    expect(heading.nextElementSibling?.textContent).toBe(ResumeText.Role);
    expect(classesOf(heading.nextElementSibling)).toEqual([
      'text-muted-foreground',
    ]);
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('prints: no part of it is hidden in a print (R-13)', () => {
    const container = renderOn(Route.Home);
    expect(
      Array.from(container.querySelectorAll('*'))
        .flatMap(classesOf)
        .filter((name) => name.startsWith('print:')),
    ).toEqual([]);
  });
});

describe('SiteIdentity on each other page (index-foundation R-06, I-07)', () => {
  it.each(OTHER_PAGES)(
    'on %s it is one link to /, with the photograph, the name and the role, and no heading',
    (pathname) => {
      const container = renderOn(pathname);
      const link = screen.getByRole('link', { name: LINK_NAME });
      expect(container.children).toHaveLength(1);
      expect(container.firstElementChild).toBe(link);
      expect(link.getAttribute('href')).toBe(Route.Home);
      expect(link.querySelectorAll('img')).toHaveLength(1);
      expect(screen.queryByRole('heading')).toBeNull();
    },
  );

  it('does not print, and its focus ring has a corner of 6px (R-13)', () => {
    renderOn(Route.Resume);
    expect(classesOf(screen.getByRole('link'))).toEqual(
      expect.arrayContaining(['print:hidden', 'rounded-link', 'group']),
    );
  });

  it('on hover its role gets --foreground in 150ms on ease, and on a push with no transition', () => {
    renderOn(Route.Resume);
    expect(classesOf(screen.getByText(ResumeText.Role))).toEqual([
      'block',
      'text-muted-foreground',
      'transition-link',
      'duration-150',
      'ease-standard',
      'group-hover:text-foreground',
      'group-active:text-foreground',
      'group-active:transition-none',
    ]);
  });
});

describe('the photograph of the top row (index-foundation, the top row)', () => {
  it.each([Route.Home, Route.Resume])(
    'on %s it is the small file at 40px, round, with an edge in --border and an empty alt, and loads at once',
    (pathname) => {
      const image = renderOn(pathname).querySelector('img');
      expect(image?.getAttribute('src')).toMatch(/portrait-small\.webp$/);
      expect([
        image?.getAttribute('width'),
        image?.getAttribute('height'),
        image?.getAttribute('alt'),
        image?.getAttribute('loading'),
      ]).toEqual(['120', '120', '', 'eager']);
      expect(classesOf(image)).toEqual([
        'size-10',
        'rounded-full',
        'outline-1',
        '-outline-offset-1',
        'outline-border',
      ]);
    },
  );

  it.each([Route.Home, Route.Resume])(
    'on %s no text of the block wraps',
    (pathname) => {
      const block = renderOn(pathname).firstElementChild;
      expect(classesOf(block)).toEqual(
        expect.arrayContaining(['flex', 'gap-3', 'whitespace-nowrap']),
      );
    },
  );
});
