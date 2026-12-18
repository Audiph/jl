import { render } from '@testing-library/react';
import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FOCUS_TARGET_TAB_INDEX } from '../../focus';
import { MAIN_ID, Route, SectionId } from '../../routes';
import { RouteFocus } from '../route-focus';

vi.mock('next/navigation', () => ({ usePathname: vi.fn() }));

const STUDY_PATH = '/work/ravel';

interface PageTargets {
  readonly main: HTMLElement;
  readonly work: HTMLElement;
}

const pageWithTargets = (): PageTargets => {
  const main = document.createElement('main');
  main.id = MAIN_ID;
  main.tabIndex = FOCUS_TARGET_TAB_INDEX;
  const work = document.createElement('section');
  work.id = SectionId.Work;
  work.tabIndex = FOCUS_TARGET_TAB_INDEX;
  main.append(work);
  document.body.append(main);
  return { main, work };
};

const renderOn = (pathname: string) => {
  vi.mocked(usePathname).mockReturnValue(pathname);
  return render(<RouteFocus />);
};

const goTo = (rerender: (ui: ReactNode) => void, pathname: string) => {
  vi.mocked(usePathname).mockReturnValue(pathname);
  rerender(<RouteFocus />);
};

afterEach(() => {
  window.history.replaceState(null, '', Route.Home);
  document.body.replaceChildren();
});

describe('RouteFocus (Next 34, backlog item 27 (c))', () => {
  it('renders no element', () => {
    const { container } = renderOn(Route.Home);
    expect(container.childNodes).toHaveLength(0);
  });

  it('puts no focus on main on the first load', () => {
    const { main } = pageWithTargets();
    const focus = vi.spyOn(main, 'focus');
    renderOn(STUDY_PATH);
    expect(focus).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(document.body);
  });

  it('moves the focus to main with no scroll after a change of route', () => {
    const { main } = pageWithTargets();
    const focus = vi.spyOn(main, 'focus');
    const { rerender } = renderOn(Route.Home);
    window.history.replaceState(null, '', STUDY_PATH);
    goTo(rerender, STUDY_PATH);
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
    expect(document.activeElement).toBe(main);
  });

  it('moves the focus to the section of the hash, and not to main, after a change of route to an address with a hash', () => {
    const { main, work } = pageWithTargets();
    const mainFocus = vi.spyOn(main, 'focus');
    const { rerender } = renderOn(STUDY_PATH);
    window.history.replaceState(null, '', Route.Work);
    goTo(rerender, Route.Home);
    expect(mainFocus).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(work);
  });

  it('moves no focus when the page renders again on the same route', () => {
    const { main } = pageWithTargets();
    const focus = vi.spyOn(main, 'focus');
    const { rerender } = renderOn(Route.Home);
    goTo(rerender, Route.Home);
    expect(focus).not.toHaveBeenCalled();
  });
});
