import { act, render, renderHook } from '@testing-library/react';
import { type ReactNode, useContext } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { StudySlug } from '../../content/studies';
import { type IntroRoute, Route, studyRoute } from '../../routes';
import {
  IntroContext,
  useIntro,
  useIntroFlag,
  useIntroPlay,
} from '../intro-context';

const STUDY_ROUTE = studyRoute(StudySlug.Ravel);
const OTHER_STUDY_ROUTE = studyRoute(StudySlug.Continue);

interface ProviderProps {
  readonly children: ReactNode;
}

const Provider = ({ children }: ProviderProps) => (
  <IntroContext value={useIntroFlag()}>{children}</IntroContext>
);

interface RoutesProps {
  readonly routes: ReadonlyArray<IntroRoute>;
}

interface IntroProps {
  readonly route: IntroRoute;
}

const Intro = ({ route }: IntroProps) => (
  <p data-route={route}>{String(useIntroPlay(route))}</p>
);

const Routes = ({ routes }: RoutesProps) => (
  <Provider>
    {routes.map((route) => (
      <Intro key={route} route={route} />
    ))}
  </Provider>
);

const playsOf = (container: HTMLElement): ReadonlyArray<string> =>
  Array.from(container.querySelectorAll('p')).map(
    (part) => `${part.dataset['route']} ${part.textContent}`,
  );

describe('the intro flag, a set of routes (hero R-03, studies I-05)', () => {
  it('starts with no route played, for each page load', () => {
    const { result } = renderHook(() => useIntroFlag());
    expect([...result.current.played]).toEqual([]);
  });

  it('holds each route after markPlayed, one time, and keeps the others', () => {
    const { result } = renderHook(() => useIntroFlag());
    act(() => result.current.markPlayed(Route.Home));
    act(() => result.current.markPlayed(STUDY_ROUTE));
    act(() => result.current.markPlayed(Route.Home));
    expect([...result.current.played]).toEqual([Route.Home, STUDY_ROUTE]);
  });

  it('keeps the same value while nothing changes, also after a route played again, so its consumers do not render again', () => {
    const { result, rerender } = renderHook(() => useIntroFlag());
    const first = result.current;
    rerender();
    expect(result.current).toBe(first);
    act(() => result.current.markPlayed(Route.Home));
    const second = result.current;
    act(() => result.current.markPlayed(Route.Home));
    expect(result.current).toBe(second);
  });

  it('with no provider, holds no route, and markPlayed does nothing', () => {
    const { result } = renderHook(() => useIntro());
    expect([...result.current.played]).toEqual([]);
    expect(() => result.current.markPlayed(Route.Home)).not.toThrow();
    expect([
      ...renderHook(() => useContext(IntroContext)).result.current.played,
    ]).toEqual([]);
  });

  it('useIntro reads the value of the nearest provider', () => {
    const markPlayed = () => undefined;
    const Reader = () => <p>{[...useIntro().played].join()}</p>;
    const { container } = render(
      <IntroContext value={{ played: new Set([Route.Home]), markPlayed }}>
        <Reader />
      </IntroContext>,
    );
    expect(container.textContent).toBe(Route.Home);
  });
});

describe('useIntroPlay: the intro of a route plays one time at most in a page load (studies I-05)', () => {
  it('/ and a study each play on their first mount in one provider', () => {
    const { container } = render(<Routes routes={[Route.Home, STUDY_ROUTE]} />);
    expect(playsOf(container)).toEqual([
      `${Route.Home} true`,
      `${STUDY_ROUTE} true`,
    ]);
  });

  it('a second mount of / and of the study in the same provider does not play, and another study still plays', () => {
    const { container, rerender } = render(
      <Routes routes={[Route.Home, STUDY_ROUTE]} />,
    );
    rerender(<Routes routes={[]} />);
    rerender(<Routes routes={[Route.Home, STUDY_ROUTE, OTHER_STUDY_ROUTE]} />);
    expect(playsOf(container)).toEqual([
      `${Route.Home} false`,
      `${STUDY_ROUTE} false`,
      `${OTHER_STUDY_ROUTE} true`,
    ]);
  });

  it('a new provider, as after a reload, plays each route again', () => {
    const first = render(<Routes routes={[Route.Home, STUDY_ROUTE]} />);
    first.unmount();
    const { container } = render(<Routes routes={[Route.Home, STUDY_ROUTE]} />);
    expect(playsOf(container)).toEqual([
      `${Route.Home} true`,
      `${STUDY_ROUTE} true`,
    ]);
  });

  it('marks its route played after it mounts with the intro, and not when it shows complete', () => {
    const markPlayed = vi.fn();
    const { unmount } = render(
      <IntroContext value={{ played: new Set<IntroRoute>(), markPlayed }}>
        <Intro route={STUDY_ROUTE} />
      </IntroContext>,
    );
    expect(markPlayed.mock.calls).toEqual([[STUDY_ROUTE]]);
    unmount();
    render(
      <IntroContext value={{ played: new Set([STUDY_ROUTE]), markPlayed }}>
        <Intro route={STUDY_ROUTE} />
      </IntroContext>,
    );
    expect(markPlayed).toHaveBeenCalledTimes(1);
  });

  it('keeps its answer while it is mounted, whatever the set holds after the mount (hero I-05)', () => {
    const markPlayed = vi.fn();
    const { container, rerender } = render(
      <IntroContext value={{ played: new Set<IntroRoute>(), markPlayed }}>
        <Intro route={STUDY_ROUTE} />
      </IntroContext>,
    );
    rerender(
      <IntroContext value={{ played: new Set([STUDY_ROUTE]), markPlayed }}>
        <Intro route={STUDY_ROUTE} />
      </IntroContext>,
    );
    expect(playsOf(container)).toEqual([`${STUDY_ROUTE} true`]);
  });
});
