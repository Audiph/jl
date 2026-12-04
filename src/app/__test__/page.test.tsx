import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { classesOf } from '../../__test__/helpers/classes';
import { wordsByStep } from '../../__test__/helpers/words';
import { renderToStaticMarkup } from 'react-dom/server';
import { HeroText, LinkLabel, splitWords, WorkText } from '../../copy';
import { IntroClass, MotionClass } from '../../motion/settings';
import { Route, SectionId } from '../../routes';
import { CONTACT_ADDRESS } from '../../site';
import HomePage, { metadata } from '../page';

const SHORT_HEADLINE = 'Three plain words';
const heroOf = (container: HTMLElement): Element | null =>
  container.firstElementChild;

const HERO_BODY =
  'I’m Jeff Lagarde, a full stack engineer. Five years of production TypeScript for remote teams in the UK, the US, Australia and Europe. I work from the Philippines, UTC+8.';

describe('the hero of the home page (R-06)', () => {
  it('has one H1, named by the headline (hero R-07)', () => {
    render(<HomePage />);
    expect(screen.getAllByRole('heading', { level: 1 })).toEqual([
      screen.getByRole('heading', { level: 1, name: HeroText.Headline }),
    ]);
  });

  it('measures the headline with a dimension line: 13 words', () => {
    render(<HomePage />);
    expect(screen.getByText('13 words')).toBeTruthy();
  });

  it('has the body, then the button to the contact address and the link to the résumé', () => {
    render(<HomePage />);
    expect(screen.getByText(HERO_BODY)).toBeTruthy();
    expect(
      screen
        .getAllByRole('link')
        .map((link) => [link.textContent, link.getAttribute('href')]),
    ).toEqual([
      [LinkLabel.WriteToMe, `mailto:${CONTACT_ADDRESS}`],
      [LinkLabel.ReadResume, Route.Resume],
    ]);
  });

  it('is as high as the small viewport, with the fixed header over its top', () => {
    const { container } = render(<HomePage />);
    expect(classesOf(container.firstElementChild)).toEqual(
      expect.arrayContaining(['min-h-svh', '-mt-header', 'pt-header']),
    );
  });

  it('sets its own canonical link, the root of the canonical address (R-03 of deploy)', () => {
    expect(metadata.alternates?.canonical).toBe('/');
  });
});

describe('the hero body, built from the content (R-01)', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('has the words of main with the build month 2026-12', () => {
    const { container } = render(<HomePage />);
    const body = screen.getByText(HERO_BODY);
    expect(body.tagName).toBe('P');
    expect(heroOf(container)?.contains(body)).toBe(true);
  });

  it('counts the years to the build month: six in August 2027 (R-02)', () => {
    vi.stubEnv('BUILD_MONTH', '2027-08');
    render(<HomePage />);
    expect(
      screen.getByText(HERO_BODY.replace('Five years', 'Six years')),
    ).toBeTruthy();
  });

  it('stops when the build month is missing, and shows no count (R-09)', () => {
    vi.stubEnv('BUILD_MONTH', undefined);
    expect(() => render(<HomePage />)).toThrow('BUILD_MONTH');
  });
});

describe('the count follows the headline (R-06)', () => {
  afterEach(() => {
    vi.doUnmock('../../copy');
    vi.resetModules();
  });

  it('shows 3 words for a headline of three words', async () => {
    vi.resetModules();
    vi.doMock('../../copy', async (importOriginal) => {
      const actual = await importOriginal<typeof import('../../copy')>();
      return {
        ...actual,
        HeroText: { ...actual.HeroText, Headline: SHORT_HEADLINE },
      };
    });
    const { default: ChangedPage } = await import('../page');
    render(<ChangedPage />);
    expect(
      screen.getByRole('heading', { level: 1, name: SHORT_HEADLINE }),
    ).toBeTruthy();
    expect(screen.getByText('3 words')).toBeTruthy();
  });
});

describe('the Work section (motion-foundation R-15)', () => {
  it('follows the hero, with id="work", the heading Work and the body of the Copy table', () => {
    const { container } = render(<HomePage />);
    const work = document.getElementById(SectionId.Work);
    expect(work?.tagName).toBe('SECTION');
    expect(
      container.firstElementChild?.nextElementSibling?.firstElementChild,
    ).toBe(work);
    expect(
      screen.getByRole('heading', { level: 2, name: WorkText.Heading }),
    ).toBeTruthy();
    expect(work?.querySelector('p')?.textContent).toBe(WorkText.Body);
  });

  it('is where the header link Work goes', () => {
    expect(Route.Work).toBe(`/#${SectionId.Work}`);
  });

  it('has the section gap before it, 64px on a phone and 96px from md, and the same before the footer, outside the section so that its top is its heading', () => {
    render(<HomePage />);
    const work = document.getElementById(SectionId.Work);
    expect(classesOf(work)).toEqual([]);
    expect(classesOf(work?.parentElement)).toEqual(['py-16', 'md:py-24']);
  });

  it('puts the body in the group that moves after the heading', () => {
    render(<HomePage />);
    const body = screen.getByText(WorkText.Body);
    expect(classesOf(body.parentElement)).toContain(MotionClass.Group);
  });
});

describe('the home page with no script (motion-foundation R-11)', () => {
  it('holds the Work heading and its body in the HTML, with no style that hides them', () => {
    const html = renderToStaticMarkup(<HomePage />);
    expect(html).toContain(WorkText.Body);
    expect(html).toContain(`id="${SectionId.Work}"`);
    expect(html.match(/<h2[^>]*>.*?<\/h2>/)?.[0]).toContain(WorkText.Heading);
    expect(html).not.toContain('style=');
    expect(html).not.toMatch(/\shidden[\s=>]/);
  });
});

describe('the hero intro (hero R-01, R-02)', () => {
  it('the hero section has intro-play on a full load, and each word its step', () => {
    const { container } = render(<HomePage />);
    const hero = heroOf(container);
    expect(classesOf(hero)).toContain(IntroClass.Play);
    expect(wordsByStep(hero)).toEqual(splitWords(HeroText.Headline));
  });

  it('marks the dimension line and the group of the two actions as parts of the intro', () => {
    const { container } = render(<HomePage />);
    const hero = heroOf(container);
    expect(
      classesOf(screen.getByText('13 words').closest(`.${IntroClass.Line}`)),
    ).toContain(IntroClass.Line);
    const actions = hero?.getElementsByClassName(IntroClass.Actions) ?? [];
    expect(actions).toHaveLength(1);
    expect(
      Array.from(actions[0]?.querySelectorAll('a') ?? []).map(
        (link) => link.textContent,
      ),
    ).toEqual([LinkLabel.WriteToMe, LinkLabel.ReadResume]);
  });

  it('leaves the body out of the intro: neither it nor a wrapper inside the hero has an intro class', () => {
    const { container } = render(<HomePage />);
    const hero = heroOf(container);
    const body = screen.getByText(HERO_BODY);
    const wrappers = (element: Element | null): ReadonlyArray<Element> =>
      element === null || element === hero
        ? []
        : [element, ...wrappers(element.parentElement)];
    expect(
      wrappers(body).flatMap((element) =>
        classesOf(element).filter((name) =>
          Object.values(IntroClass).some((introClass) =>
            name.startsWith(introClass),
          ),
        ),
      ),
    ).toEqual([]);
  });

  it('holds intro-play in the static HTML, with no style attribute (R-02)', () => {
    const html = renderToStaticMarkup(<HomePage />);
    expect(html.match(/<section[^>]*>/)?.[0]).toContain(IntroClass.Play);
    expect(html).not.toContain('style=');
  });
});

describe('CSS and GSAP never control the same element (hero I-01)', () => {
  it('the hero has no motion-word or motion-group class, and is in no Entrance', () => {
    const { container } = render(<HomePage />);
    const hero = heroOf(container);
    Object.values(MotionClass).forEach((motionClass) =>
      expect(hero?.getElementsByClassName(motionClass)).toHaveLength(0),
    );
    expect(hero?.tagName).toBe('SECTION');
    expect(hero?.id).toBe('');
    expect(screen.getByRole('heading', { level: 1 }).closest('section')).toBe(
      hero,
    );
  });

  it('the Work section has no intro class', () => {
    render(<HomePage />);
    const work = document.getElementById(SectionId.Work);
    expect(
      Array.from(work?.querySelectorAll('*') ?? []).filter((element) =>
        classesOf(element).some((name) =>
          Object.values(IntroClass).some((introClass) =>
            name.startsWith(introClass),
          ),
        ),
      ),
    ).toEqual([]);
  });
});
