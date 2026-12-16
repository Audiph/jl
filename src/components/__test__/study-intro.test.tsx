import { render } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import {
  classesOf,
  classListOf,
  introClassesOf,
} from '../../__test__/helpers/classes';
import { StudySlug } from '../../content/studies';
import { IntroContext } from '../../motion/intro-context';
import { MotionProvider } from '../../motion/motion-provider';
import { IntroClass } from '../../motion/settings';
import { type IntroRoute, Route, studyRoute } from '../../routes';
import { HeroIntro } from '../hero-intro';
import { FIRST_SCREEN_BAND } from '../section-band';
import { StudyIntro } from '../study-intro';

const ROUTE = studyRoute(StudySlug.Ravel);
const OTHER_ROUTE = studyRoute(StudySlug.Continue);

interface PageProps {
  readonly route?: IntroRoute;
  readonly hero?: boolean;
}

const Page = ({ route, hero = false }: PageProps) => (
  <MotionProvider>
    {hero ? <HeroIntro>Headline</HeroIntro> : null}
    {route === undefined ? null : <StudyIntro route={route}>Title</StudyIntro>}
  </MotionProvider>
);

const studyOf = (container: HTMLElement): Element | null =>
  container.querySelector('section:last-of-type');

describe('StudyIntro (studies R-07)', () => {
  it('is a section around its children, with no class of a word count (look-foundation R-11)', () => {
    const { container } = render(
      <StudyIntro route={ROUTE}>
        <p>Title</p>
      </StudyIntro>,
    );
    expect(studyOf(container)?.textContent).toBe('Title');
    expect(introClassesOf(studyOf(container))).toEqual([IntroClass.Play]);
  });

  it('has the padding of a first screen, the one of / (look-pages R-01, I-03)', () => {
    const { container } = render(<StudyIntro route={ROUTE}>Title</StudyIntro>);
    expect(classesOf(studyOf(container))).toEqual([
      ...classListOf(FIRST_SCREEN_BAND),
      IntroClass.Play,
    ]);
  });

  it('puts intro-play in the server render, so the intro plays with no script', () => {
    const html = renderToStaticMarkup(<Page route={ROUTE} />);
    expect(html).toContain(IntroClass.Play);
  });

  it('with no provider, plays the intro', () => {
    const { container } = render(<StudyIntro route={ROUTE}>Title</StudyIntro>);
    expect(classesOf(studyOf(container))).toContain(IntroClass.Play);
  });

  it('in one provider, the first mount plays and a second mount of the same study does not', () => {
    const { container, rerender } = render(<Page route={ROUTE} />);
    expect(classesOf(studyOf(container))).toContain(IntroClass.Play);
    rerender(<Page />);
    expect(studyOf(container)).toBeNull();
    rerender(<Page route={ROUTE} />);
    expect(introClassesOf(studyOf(container))).toEqual([]);
  });

  it('another study plays after the first one played', () => {
    const { container, rerender } = render(<Page route={ROUTE} />);
    rerender(<Page />);
    rerender(<Page route={OTHER_ROUTE} />);
    expect(classesOf(studyOf(container))).toContain(IntroClass.Play);
  });

  it('a study and the hero play one time each in one provider: the hero after a return shows complete (R-09)', () => {
    const { container, rerender } = render(<Page hero />);
    expect(
      classesOf(container.querySelector('section')).includes(IntroClass.Play),
    ).toBe(true);
    rerender(<Page route={ROUTE} />);
    expect(classesOf(studyOf(container))).toContain(IntroClass.Play);
    rerender(<Page hero />);
    expect(classesOf(container.querySelector('section'))).not.toContain(
      IntroClass.Play,
    );
  });

  it('marks its own route played, and not the route of the hero', () => {
    const markPlayed = vi.fn();
    render(
      <IntroContext value={{ played: new Set<IntroRoute>(), markPlayed }}>
        <StudyIntro route={ROUTE}>Title</StudyIntro>
      </IntroContext>,
    );
    expect(markPlayed.mock.calls).toEqual([[ROUTE]]);
    expect(markPlayed).not.toHaveBeenCalledWith(Route.Home);
  });
});
