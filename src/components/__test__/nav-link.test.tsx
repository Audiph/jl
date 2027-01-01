import { fireEvent, render, screen } from '@testing-library/react';
import { usePathname } from 'next/navigation';
import { classesOf, transitionClassesOf } from '../../__test__/helpers/classes';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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

const sectionWithSpies = (id: SectionId = SectionId.Work) => {
  const scrollIntoView = vi.fn();
  const section = Object.assign(focusTargetWithId(id), { scrollIntoView });
  return {
    section,
    scrollIntoView,
    focus: vi.spyOn(section, 'focus'),
    pushState: vi.spyOn(window.history, 'pushState'),
    replaceState: vi.spyOn(window.history, 'replaceState'),
  };
};

describe('NavLink to a section of the page (Next 34, backlog items 27 (c) and 52 (a))', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', Route.Home);
  });

  afterEach(() => {
    document.body.replaceChildren();
  });

  it('on the home page, a click on Work focuses its section with no scroll, so the next Tab goes into it', () => {
    const { section, focus } = sectionWithSpies();
    fireEvent.click(renderLinkOn(Route.Home, Route.Work));
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
    expect(document.activeElement).toBe(section);
  });

  it('adds the history entry before it scrolls, so Back returns to the place of the click', () => {
    const { pushState, scrollIntoView } = sectionWithSpies();
    fireEvent.click(renderLinkOn(Route.Home, Route.Work));
    expect(window.location.hash).toBe(`#${SectionId.Work}`);
    expect(pushState).toHaveBeenCalledBefore(scrollIntoView);
  });

  it('scrolls and focuses again on a second click, and adds no second history entry', () => {
    const { focus, pushState, scrollIntoView } = sectionWithSpies();
    const link = renderLinkOn(Route.Home, Route.Work);
    fireEvent.click(link);
    fireEvent.click(link);
    expect(scrollIntoView).toHaveBeenCalledTimes(2);
    expect(focus).toHaveBeenCalledTimes(2);
    expect(pushState).toHaveBeenCalledTimes(1);
  });

  it('tells the router of a second click too, so a page that still loads does not open after it', () => {
    const { replaceState } = sectionWithSpies();
    const link = renderLinkOn(Route.Home, Route.Work);
    fireEvent.click(link);
    expect(replaceState).not.toHaveBeenCalled();
    fireEvent.click(link);
    expect(replaceState).toHaveBeenCalledExactlyOnceWith(null, '', Route.Work);
  });

  it('from Work, a click on Lab goes to Lab, with its own history entry', () => {
    const work = sectionWithSpies(SectionId.Work);
    const lab = sectionWithSpies(SectionId.Lab);
    window.history.replaceState(null, '', Route.Work);
    fireEvent.click(renderLinkOn(Route.Home, Route.Lab));
    expect(window.location.hash).toBe(`#${SectionId.Lab}`);
    expect(lab.pushState).toHaveBeenCalledTimes(1);
    expect(lab.scrollIntoView).toHaveBeenCalledTimes(1);
    expect(work.scrollIntoView).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(lab.section);
  });

  it('scrolls on the first click when the address has a query, and drops the query', () => {
    const { scrollIntoView } = sectionWithSpies();
    window.history.replaceState(null, '', `${Route.Home}?utm_source=linkedin`);
    fireEvent.click(renderLinkOn(Route.Home, Route.Work));
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(window.location.search).toBe('');
    expect(window.location.hash).toBe(`#${SectionId.Work}`);
  });

  it('takes the click from the browser and from the Link of Next.js', () => {
    sectionWithSpies();
    expect(fireEvent.click(renderLinkOn(Route.Home, Route.Work))).toBe(false);
  });

  it('on a study, a click on Work is left to the change of route', () => {
    const { section, pushState, scrollIntoView } = sectionWithSpies();
    fireEvent.click(renderLinkOn(studyRoute(StudySlug.Ravel), Route.Work));
    expect(document.activeElement).not.toBe(section);
    expect(scrollIntoView).not.toHaveBeenCalled();
    expect(pushState).not.toHaveBeenCalled();
  });

  it('a click with a modifier key is left to the browser, which opens the link elsewhere', () => {
    const { section, pushState, scrollIntoView } = sectionWithSpies();
    const link = renderLinkOn(Route.Home, Route.Work);
    expect(fireEvent.click(link, { metaKey: true })).toBe(true);
    expect(document.activeElement).not.toBe(section);
    expect(scrollIntoView).not.toHaveBeenCalled();
    expect(pushState).not.toHaveBeenCalled();
  });
});
