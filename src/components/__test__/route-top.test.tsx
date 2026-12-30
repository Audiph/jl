import { act, render } from '@testing-library/react';
import { usePathname } from 'next/navigation';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { StudySlug } from '../../content/studies';
import { Route, studyRoute } from '../../routes';
import { RouteTop } from '../route-top';

vi.mock('next/navigation', () => ({ usePathname: vi.fn() }));

const STUDY_PATH = studyRoute(StudySlug.Ravel);

const scrollTo = vi.fn();

const pageOn = (pathname: string) => {
  window.history.replaceState(null, '', pathname);
  vi.mocked(usePathname).mockReturnValue(pathname);
  const { container, rerender } = render(<RouteTop />);
  const goTo = (address: string) => {
    window.history.replaceState(null, '', address);
    vi.mocked(usePathname).mockReturnValue(window.location.pathname);
    rerender(<RouteTop />);
  };
  const traverseTo = (address: string) => {
    window.history.replaceState(null, '', address);
    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    goTo(address);
  };
  return { container, goTo, traverseTo };
};

beforeEach(() => {
  scrollTo.mockClear();
  vi.stubGlobal('scrollTo', scrollTo);
});

afterEach(() => {
  vi.unstubAllGlobals();
  window.history.replaceState(null, '', Route.Home);
});

describe('RouteTop: a page opens at its top, with the top row in view (index-foundation R-06)', () => {
  it('renders no element, and does not scroll on the first load', () => {
    const { container } = pageOn(STUDY_PATH);
    expect(container.childNodes).toHaveLength(0);
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('goes to the top one time after a link to another page', () => {
    const { goTo } = pageOn(Route.Resume);
    goTo(Route.Home);
    expect(scrollTo.mock.calls).toEqual([[0, 0]]);
  });

  it('leaves the scroll to the section after a link with a hash', () => {
    const { goTo } = pageOn(STUDY_PATH);
    goTo(Route.Work);
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('leaves the scroll that the browser puts back after Back or Forward', () => {
    const { traverseTo } = pageOn(STUDY_PATH);
    traverseTo(Route.Home);
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('goes to the top after a link that follows a Back to another page', () => {
    const { goTo, traverseTo } = pageOn(STUDY_PATH);
    traverseTo(Route.Home);
    goTo(Route.Resume);
    expect(scrollTo.mock.calls).toEqual([[0, 0]]);
  });

  it('goes to the top after a link that follows a Back inside one page, from a hash', () => {
    const { goTo, traverseTo } = pageOn(Route.Home);
    traverseTo(Route.Home);
    goTo(Route.Resume);
    expect(scrollTo.mock.calls).toEqual([[0, 0]]);
  });

  it('listens to nothing after it leaves the page', () => {
    const remove = vi.spyOn(window, 'removeEventListener');
    vi.mocked(usePathname).mockReturnValue(Route.Home);
    render(<RouteTop />).unmount();
    expect(remove).toHaveBeenCalledWith('popstate', expect.any(Function));
  });
});
