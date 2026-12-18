import { act, render } from '@testing-library/react';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { focusTargetWithId, TargetTag } from '../../__test__/helpers/focus';
import { StudySlug } from '../../content/studies';
import { MAIN_ID, Route, SectionId, studyRoute } from '../../routes';
import { RouteFocus } from '../route-focus';

vi.mock('next/navigation', () => ({ usePathname: vi.fn() }));

interface PageTargets {
  readonly main: HTMLElement;
  readonly work: HTMLElement;
}

const STUDY_PATH = studyRoute(StudySlug.Ravel);

const pageWithTargets = (): PageTargets => {
  const main = focusTargetWithId(MAIN_ID, TargetTag.Main);
  return {
    main,
    work: focusTargetWithId(SectionId.Work, TargetTag.Section, main),
  };
};

const renderOn = (pathname: string) => {
  vi.mocked(usePathname).mockReturnValue(pathname);
  return render(<RouteFocus />);
};

const goTo = (rerender: (ui: ReactNode) => void, pathname: string) => {
  vi.mocked(usePathname).mockReturnValue(pathname);
  rerender(<RouteFocus />);
};

const traverseTo = (address: string) => {
  window.history.replaceState(null, '', address);
  act(() => {
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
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

  it('moves no focus after Back, so the place of the page is kept, and moves it again after the next link', () => {
    const { main } = pageWithTargets();
    const focus = vi.spyOn(main, 'focus');
    window.history.replaceState(null, '', STUDY_PATH);
    const { rerender } = renderOn(STUDY_PATH);
    traverseTo(Route.Home);
    goTo(rerender, Route.Home);
    expect(focus).not.toHaveBeenCalled();
    window.history.replaceState(null, '', STUDY_PATH);
    goTo(rerender, STUDY_PATH);
    expect(focus).toHaveBeenCalledTimes(1);
  });

  it('stops listening for Back when it unmounts', () => {
    const remove = vi.spyOn(window, 'removeEventListener');
    const { unmount } = renderOn(Route.Home);
    unmount();
    expect(remove).toHaveBeenCalledWith('popstate', expect.any(Function));
  });
});
