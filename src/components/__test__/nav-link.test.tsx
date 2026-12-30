import { fireEvent, render, screen } from '@testing-library/react';
import { usePathname } from 'next/navigation';
import { classesOf, transitionClassesOf } from '../../__test__/helpers/classes';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { focusTargetWithId } from '../../__test__/helpers/focus';
import { StudySlug } from '../../content/studies';
import { Route, SectionId, studyRoute } from '../../routes';
import { isCurrentPage, NavLink } from '../nav-link';

vi.mock('next/navigation', () => ({ usePathname: vi.fn() }));

const renderLinkOn = (pathname: string, href: Route) => {
  vi.mocked(usePathname).mockReturnValue(pathname);
  render(<NavLink href={href}>The link</NavLink>);
  return screen.getByRole('link', { name: 'The link' });
};

describe('NavLink (index-foundation R-08)', () => {
  it('marks the link of the current page, with aria-current and --foreground', () => {
    const link = renderLinkOn(Route.Resume, Route.Resume);
    expect(link.getAttribute('aria-current')).toBe('page');
    expect(classesOf(link)).toContain('text-foreground');
    expect(classesOf(link)).not.toContain('text-muted-foreground');
  });

  it('leaves a link to another page unmarked, in --muted-foreground', () => {
    const link = renderLinkOn(Route.Home, Route.Resume);
    expect(link.hasAttribute('aria-current')).toBe(false);
    expect(classesOf(link)).toContain('text-muted-foreground');
    expect(classesOf(link)).not.toContain('text-foreground');
  });

  it('never marks Work, a link with a fragment, on the home page', () => {
    expect(
      renderLinkOn(Route.Home, Route.Work).hasAttribute('aria-current'),
    ).toBe(false);
  });

  it('on / only a link to / is current, and on /resume only the résumé', () => {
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

  it('makes a hit area of at least 44px by 44px around its text (R-12)', () => {
    expect(classesOf(renderLinkOn(Route.Home, Route.Resume))).toEqual(
      expect.arrayContaining([
        'relative',
        'inline-block',
        'before:absolute',
        'before:min-h-11',
        'before:min-w-11',
      ]),
    );
  });

  it('has no underline and no wrap, a corner of 6px for its ring, and its hover colour in 150ms on ease', () => {
    const classes = classesOf(renderLinkOn(Route.Home, Route.Work));
    expect(classes).toEqual(
      expect.arrayContaining([
        'rounded-link',
        'whitespace-nowrap',
        'duration-150',
        'ease-standard',
        'hover:text-foreground',
      ]),
    );
    expect(classes.filter((name) => name.includes('underline'))).toEqual([]);
  });

  it('transitions its colour and its underline only, so the focus outline shows at once (look-pages R-10, D3)', () => {
    const classes = classesOf(renderLinkOn(Route.Home, Route.Work));
    expect(classes).toContain('transition-link');
    expect(transitionClassesOf(classes)).toEqual(['transition-link']);
  });
});

describe('NavLink on a push (index-foundation R-08)', () => {
  it('shows the colour of its hover at once while it is pressed', () => {
    expect(classesOf(renderLinkOn(Route.Home, Route.Work))).toEqual(
      expect.arrayContaining([
        'active:text-foreground',
        'active:transition-none',
      ]),
    );
  });
});

describe('NavLink to a section of the page (Next 34, backlog item 27 (c))', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  it('on the home page, a click on Work focuses its section with no scroll, so the next Tab goes into it', () => {
    const section = focusTargetWithId(SectionId.Work);
    const focus = vi.spyOn(section, 'focus');
    fireEvent.click(renderLinkOn(Route.Home, Route.Work));
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
    expect(document.activeElement).toBe(section);
  });

  it('on a study, a click on Work moves no focus: the change of route does it', () => {
    const section = focusTargetWithId(SectionId.Work);
    fireEvent.click(renderLinkOn(studyRoute(StudySlug.Ravel), Route.Work));
    expect(document.activeElement).not.toBe(section);
  });

  it('a click with a modifier key moves no focus', () => {
    const section = focusTargetWithId(SectionId.Work);
    fireEvent.click(renderLinkOn(Route.Home, Route.Work), { metaKey: true });
    expect(document.activeElement).not.toBe(section);
  });
});
