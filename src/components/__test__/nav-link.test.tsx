import { fireEvent, render, screen } from '@testing-library/react';
import { usePathname } from 'next/navigation';
import { classesOf, transitionClassesOf } from '../../__test__/helpers/classes';
import { describe, expect, it, vi } from 'vitest';
import { LinkLabel } from '../../copy';
import { FOCUS_TARGET_TAB_INDEX } from '../../focus';
import { Route, SectionId } from '../../routes';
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

  it('has a hit area at least 44px by 44px, touching its neighbours by a padding of 12px (look-foundation D4)', () => {
    expect(classesOf(renderLinkOn(Route.Home, Route.Home))).toEqual(
      expect.arrayContaining(['min-h-11', 'min-w-11', 'px-3']),
    );
  });

  it('is 14px at weight 500 in --foreground, with its colour on hover in 150ms on ease (look-foundation R-06)', () => {
    const classes = classesOf(renderLinkOn(Route.Home, Route.Work));
    expect(classes).toEqual(
      expect.arrayContaining([
        'type-small',
        'font-medium',
        'text-foreground',
        'transition-link',
        'duration-150',
        'ease-standard',
      ]),
    );
    expect(classes).not.toContain('text-body');
  });

  it('transitions its colour and its underline only, so the focus outline shows at once (look-pages R-10, D3)', () => {
    const classes = classesOf(renderLinkOn(Route.Home, Route.Work));
    expect(classes).toContain('transition-link');
    expect(transitionClassesOf(classes)).toEqual(['transition-link']);
  });
});

describe('NavLink on a push (tokens-followup R-06)', () => {
  it('shows the ink of its hover at once while it is pressed', () => {
    expect(classesOf(renderLinkOn(Route.Home, Route.Work))).toEqual(
      expect.arrayContaining([
        'hover:text-primary',
        'active:text-primary',
        'active:transition-none',
      ]),
    );
  });
});

describe('NavLink with a short label (tokens-followup R-01)', () => {
  const renderHomeLink = () => {
    vi.mocked(usePathname).mockReturnValue(Route.Home);
    render(
      <NavLink href={Route.Home} shortLabel={LinkLabel.HomeShort}>
        {LinkLabel.Home}
      </NavLink>,
    );
  };

  it('shows the short label below xs, hidden from a screen reader', () => {
    renderHomeLink();
    const short = screen.getByText(LinkLabel.HomeShort);
    expect(short.getAttribute('aria-hidden')).toBe('true');
    expect(classesOf(short)).toEqual(['xs:hidden']);
  });

  it('shows the full label from xs, and keeps it for a screen reader below xs', () => {
    renderHomeLink();
    expect(classesOf(screen.getByText(LinkLabel.Home))).toEqual([
      'sr-only',
      'xs:not-sr-only',
    ]);
  });

  it('is named by the full label, and not by the short one', () => {
    renderHomeLink();
    expect(screen.getByRole('link', { name: LinkLabel.Home })).toBeTruthy();
    expect(
      screen.queryByRole('link', { name: LinkLabel.HomeShort }),
    ).toBeNull();
  });

  it('holds only its label when it has no short label', () => {
    const link = renderLinkOn(Route.Home, Route.Work);
    expect(link.children).toHaveLength(0);
    expect(link.textContent).toBe('The link');
  });
});

describe('NavLink to a section of the page (Next 34, backlog item 27 (c))', () => {
  const sectionWithId = (id: SectionId): HTMLElement => {
    const section = document.createElement('section');
    section.id = id;
    section.tabIndex = FOCUS_TARGET_TAB_INDEX;
    document.body.append(section);
    return section;
  };

  it.each([
    [Route.Work, SectionId.Work],
    [Route.Contact, SectionId.Contact],
  ])(
    'on the home page, a click on %s focuses section#%s with no scroll, so the next Tab goes into it',
    (href, id) => {
      const section = sectionWithId(id);
      const focus = vi.spyOn(section, 'focus');
      fireEvent.click(renderLinkOn(Route.Home, href));
      expect(focus).toHaveBeenCalledWith({ preventScroll: true });
      expect(document.activeElement).toBe(section);
      section.remove();
    },
  );

  it('on a study, a click on Work moves no focus: the change of route does it', () => {
    const section = sectionWithId(SectionId.Work);
    fireEvent.click(renderLinkOn('/work/ravel', Route.Work));
    expect(document.activeElement).not.toBe(section);
    section.remove();
  });

  it('a click with a modifier key moves no focus', () => {
    const section = sectionWithId(SectionId.Work);
    fireEvent.click(renderLinkOn(Route.Home, Route.Work), { metaKey: true });
    expect(document.activeElement).not.toBe(section);
    section.remove();
  });
});
