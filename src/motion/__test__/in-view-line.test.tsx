import { act, render } from '@testing-library/react';
import { StrictMode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { classesOf } from '../../__test__/helpers/classes';
import { StudySlug } from '../../content/studies';
import { type IntroRoute, Route, studyRoute } from '../../routes';
import { InViewLine, shouldHide } from '../in-view-line';
import { IntroContext } from '../intro-context';
import { MotionProvider } from '../motion-provider';
import {
  LINE_VIEW_INSET,
  LINE_VIEW_MARGIN,
  LineClass,
  REDUCED_MOTION_QUERY,
} from '../settings';

interface Geometry {
  readonly top: number;
  readonly scrollY: number;
  readonly innerHeight: number;
  readonly scrollHeight: number;
}

interface MediaAnswer {
  readonly matches: boolean;
}

const SCREEN_HEIGHT = 800;
const PAGE_HEIGHT = 4_000;
const BELOW_SCREEN = 1_600;
const ON_SCREEN = 400;
const ABOVE_SCREEN = -200;
const SCROLLED = 1_000;
const LINE_TEXT = '8 roles';
const SCROLL_HEIGHT = 'scrollHeight';

interface ObserverMade {
  (observer: FakeObserver): void;
}

const created = vi.fn<ObserverMade>();

class FakeObserver {
  readonly callback: IntersectionObserverCallback;
  readonly options: IntersectionObserverInit | undefined;
  readonly observe = vi.fn();
  readonly disconnect = vi.fn();

  constructor(
    callback: IntersectionObserverCallback,
    options?: IntersectionObserverInit,
  ) {
    this.callback = callback;
    this.options = options;
    created(this);
  }
}

const observersMade = (): ReadonlyArray<FakeObserver> =>
  created.mock.calls.map(([observer]) => observer);

const onlyObserver = (): FakeObserver => {
  const [observer] = observersMade();
  if (observer === undefined) throw new Error('no observer was made');
  return observer;
};

const entryOf = (isIntersecting: boolean): IntersectionObserverEntry =>
  ({ isIntersecting }) as IntersectionObserverEntry;

const report = (observer: FakeObserver, isIntersecting: boolean) =>
  act(() => {
    observer.callback(
      [entryOf(isIntersecting)],
      observer as unknown as IntersectionObserver,
    );
  });

const placeLine = (geometry: Geometry) => {
  vi.stubGlobal('innerHeight', geometry.innerHeight);
  vi.stubGlobal('scrollY', geometry.scrollY);
  Object.defineProperty(document.documentElement, SCROLL_HEIGHT, {
    value: geometry.scrollHeight,
    configurable: true,
  });
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
    DOMRect.fromRect({ y: geometry.top }),
  );
};

const atTop = (top: number): Geometry => ({
  top,
  scrollY: 0,
  innerHeight: SCREEN_HEIGHT,
  scrollHeight: PAGE_HEIGHT,
});

const motionOf = (reduced: boolean) =>
  vi.stubGlobal('matchMedia', (query: string): MediaAnswer => ({
    matches: reduced && query === REDUCED_MOTION_QUERY,
  }));

const renderLine = (route: IntroRoute = Route.Home) =>
  render(
    <MotionProvider>
      <InViewLine route={route}>
        <p>{LINE_TEXT}</p>
      </InViewLine>
    </MotionProvider>,
  );

const lineOf = (container: HTMLElement): Element | null =>
  container.firstElementChild;

describe('InViewLine (look-home R-07, I-02)', () => {
  beforeEach(() => {
    vi.stubGlobal('IntersectionObserver', FakeObserver);
    motionOf(false);
    placeLine(atTop(BELOW_SCREEN));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    Reflect.deleteProperty(document.documentElement, SCROLL_HEIGHT);
    created.mockClear();
  });

  it('is one div around its children', () => {
    const { container } = renderLine();
    expect(lineOf(container)?.tagName).toBe('DIV');
    expect(lineOf(container)?.textContent).toBe(LINE_TEXT);
  });

  it('hides a line that is fully below the screen, and observes it with the margin of the brief', () => {
    const { container } = renderLine();
    expect(classesOf(lineOf(container))).toEqual([LineClass.Pending]);
    expect(observersMade()).toHaveLength(1);
    expect(onlyObserver().options).toEqual({ rootMargin: LINE_VIEW_MARGIN });
    expect(onlyObserver().observe.mock.calls).toEqual([[lineOf(container)]]);
  });

  it('a first callback that does not intersect, as the one after observe(), leaves the line hidden', () => {
    const { container } = renderLine();
    report(onlyObserver(), false);
    expect(classesOf(lineOf(container))).toEqual([LineClass.Pending]);
    expect(onlyObserver().disconnect).not.toHaveBeenCalled();
  });

  it('extends the line when it comes into view, and stops observing it', () => {
    const { container } = renderLine();
    report(onlyObserver(), true);
    expect(classesOf(lineOf(container))).toEqual([LineClass.Play]);
    expect(onlyObserver().disconnect).toHaveBeenCalledTimes(1);
  });

  it('a second intersection adds no class: a line plays one time (I-02)', () => {
    const { container } = renderLine();
    report(onlyObserver(), true);
    report(onlyObserver(), false);
    report(onlyObserver(), true);
    expect(classesOf(lineOf(container))).toEqual([LineClass.Play]);
    expect(observersMade()).toHaveLength(1);
  });

  it('stops observing when it unmounts, and leaves no hidden line behind its cleanup', () => {
    const { container, unmount } = renderLine();
    const line = lineOf(container);
    unmount();
    expect(onlyObserver().disconnect).toHaveBeenCalledTimes(1);
    expect(classesOf(line)).toEqual([]);
  });

  it('in strict mode, which runs the effect twice, ends with one hidden line and one live observer', () => {
    const { container } = render(
      <StrictMode>
        <MotionProvider>
          <InViewLine route={Route.Home}>{LINE_TEXT}</InViewLine>
        </MotionProvider>
      </StrictMode>,
    );
    expect(classesOf(lineOf(container))).toEqual([LineClass.Pending]);
    expect(
      observersMade().filter(
        (observer) => observer.disconnect.mock.calls.length === 0,
      ),
    ).toHaveLength(1);
  });

  it.each([
    ['on the screen', ON_SCREEN],
    ['at the bottom edge of the screen, a pixel in view', SCREEN_HEIGHT - 1],
    ['above the screen', ABOVE_SCREEN],
  ])('leaves a line %s complete, with no observer', (_name, top) => {
    placeLine(atTop(top));
    const { container } = renderLine();
    expect(classesOf(lineOf(container))).toEqual([]);
    expect(observersMade()).toEqual([]);
  });

  it('hides a line whose top is at the bottom edge of the screen', () => {
    placeLine(atTop(SCREEN_HEIGHT));
    const { container } = renderLine();
    expect(classesOf(lineOf(container))).toEqual([LineClass.Pending]);
  });

  it('reads the top in the document from the scroll position: scrolled down, a line at the same place on the screen is in the last 10% of the page', () => {
    placeLine({ ...atTop(BELOW_SCREEN), scrollY: PAGE_HEIGHT - BELOW_SCREEN });
    const { container } = renderLine();
    expect(classesOf(lineOf(container))).toEqual([]);
    expect(observersMade()).toEqual([]);
  });

  it('leaves the line complete with less motion', () => {
    motionOf(true);
    const { container } = renderLine();
    expect(classesOf(lineOf(container))).toEqual([]);
    expect(observersMade()).toEqual([]);
  });

  it('leaves the line complete with no IntersectionObserver', () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    const { container } = renderLine();
    expect(classesOf(lineOf(container))).toEqual([]);
  });
});

describe('a hidden line can always play (look-home I-05)', () => {
  const lastTop = PAGE_HEIGHT - SCREEN_HEIGHT * LINE_VIEW_INSET;

  beforeEach(() => {
    vi.stubGlobal('IntersectionObserver', FakeObserver);
    motionOf(false);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    Reflect.deleteProperty(document.documentElement, SCROLL_HEIGHT);
    created.mockClear();
  });

  it('the margin of the observer is 10% above the bottom of the screen', () => {
    expect(LINE_VIEW_MARGIN).toBe('0px 0px -10% 0px');
    expect(LINE_VIEW_INSET).toBe(0.1);
  });

  it('leaves complete a line whose top is in the last 10% of the document, because the end of the page cannot bring it to 90% of the screen', () => {
    placeLine(atTop(lastTop + 1));
    const { container } = renderLine();
    expect(classesOf(lineOf(container))).toEqual([]);
    expect(observersMade()).toEqual([]);
  });

  it('hides a line whose top can just reach 90% of the screen at the end of the page', () => {
    placeLine(atTop(lastTop));
    const { container } = renderLine();
    expect(classesOf(lineOf(container))).toEqual([LineClass.Pending]);
  });
});

describe('a line on a return to a page (look-home R-09, D3)', () => {
  beforeEach(() => {
    vi.stubGlobal('IntersectionObserver', FakeObserver);
    motionOf(false);
    placeLine(atTop(BELOW_SCREEN));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    Reflect.deleteProperty(document.documentElement, SCROLL_HEIGHT);
    created.mockClear();
  });

  it('is complete when the flag holds its route: a client return to /', () => {
    const markPlayed = vi.fn();
    const { container } = render(
      <IntroContext
        value={{ played: new Set<IntroRoute>([Route.Home]), markPlayed }}
      >
        <InViewLine route={Route.Home}>{LINE_TEXT}</InViewLine>
      </IntroContext>,
    );
    expect(classesOf(lineOf(container))).toEqual([]);
    expect(observersMade()).toEqual([]);
  });

  it('plays when the flag holds another route only: a first visit to / from a study', () => {
    const markPlayed = vi.fn();
    const { container } = render(
      <IntroContext
        value={{
          played: new Set<IntroRoute>([studyRoute(StudySlug.Ravel)]),
          markPlayed,
        }}
      >
        <InViewLine route={Route.Home}>{LINE_TEXT}</InViewLine>
      </IntroContext>,
    );
    expect(classesOf(lineOf(container))).toEqual([LineClass.Pending]);
    expect(markPlayed.mock.calls).toEqual([[Route.Home]]);
  });
});

describe('the HTML of the server holds no class of a line (look-home I-01)', () => {
  it('writes the div with no class', () => {
    const html = renderToStaticMarkup(
      <MotionProvider>
        <InViewLine route={Route.Home}>{LINE_TEXT}</InViewLine>
      </MotionProvider>,
    );
    expect(html).toBe(`<div>${LINE_TEXT}</div>`);
  });
});

describe('shouldHide, the decision of InViewLine from the top of a line and the viewport (look-home R-07, I-05)', () => {
  const viewport = {
    innerHeight: SCREEN_HEIGHT,
    scrollY: 0,
    scrollHeight: PAGE_HEIGHT,
  };
  const lastTop = PAGE_HEIGHT - SCREEN_HEIGHT * LINE_VIEW_INSET;

  it.each([
    ['fully below the screen', BELOW_SCREEN, true],
    ['at the bottom edge of the screen', SCREEN_HEIGHT, true],
    ['a pixel in view', SCREEN_HEIGHT - 1, false],
    ['above the screen', ABOVE_SCREEN, false],
    ['at the last top that can reach 90% of the screen', lastTop, true],
    ['a pixel lower than that', lastTop + 1, false],
  ])('a line %s: %s', (_name, top, hidden) => {
    expect(shouldHide(top, viewport)).toBe(hidden);
  });

  it('adds the scroll position to the top on the screen', () => {
    expect(shouldHide(BELOW_SCREEN, { ...viewport, scrollY: SCROLLED })).toBe(
      true,
    );
    expect(
      shouldHide(BELOW_SCREEN, {
        ...viewport,
        scrollY: PAGE_HEIGHT - BELOW_SCREEN,
      }),
    ).toBe(false);
  });
});
