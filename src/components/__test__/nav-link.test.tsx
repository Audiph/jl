import { render, screen } from '@testing-library/react';
import { usePathname } from 'next/navigation';
import { classesOf } from '../../__test__/helpers/classes';
import { describe, expect, it, vi } from 'vitest';
import { Route } from '../../routes';
import { isCurrentPage, NavLink } from '../nav-link';

vi.mock('next/navigation', () => ({ usePathname: vi.fn() }));

const renderLinkOn = (pathname: string, href: Route) => {
  vi.mocked(usePathname).mockReturnValue(pathname);
  render(<NavLink href={href}>The link</NavLink>);
  return screen.getByRole('link', { name: 'The link' });
};

describe('NavLink (R-03)', () => {
  it('marks the link of the current page, with aria-current and the underline', () => {
    const link = renderLinkOn(Route.Resume, Route.Resume);
    expect(link.getAttribute('aria-current')).toBe('page');
    expect(link.classList).toContain('underline');
  });

  it('leaves a link to another page unmarked', () => {
    const link = renderLinkOn(Route.Home, Route.Resume);
    expect(link.hasAttribute('aria-current')).toBe(false);
    expect(link.classList).toContain('no-underline');
  });

  it.each([Route.Work, Route.Contact])(
    'never marks %s, a link with a fragment, on the home page',
    (href) => {
      expect(renderLinkOn(Route.Home, href).hasAttribute('aria-current')).toBe(
        false,
      );
    },
  );

  it('on / only the home link is current, and on /resume only the résumé', () => {
    const routes = Object.values(Route);
    expect(routes.filter((href) => isCurrentPage(href, Route.Home))).toEqual([
      Route.Home,
    ]);
    expect(routes.filter((href) => isCurrentPage(href, Route.Resume))).toEqual([
      Route.Resume,
    ]);
    expect(routes.filter((href) => isCurrentPage(href, '/not-a-page'))).toEqual(
      [],
    );
  });

  it('has a hit area 44px high, touching its neighbours by padding', () => {
    expect(classesOf(renderLinkOn(Route.Home, Route.Home))).toEqual(
      expect.arrayContaining(['min-h-11', 'px-2']),
    );
  });
});
