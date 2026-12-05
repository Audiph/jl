import { render } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { classesOf } from '../../__test__/helpers/classes';
import { IntroContext } from '../../motion/intro-context';
import { MotionProvider } from '../../motion/motion-provider';
import { IntroClass } from '../../motion/settings';
import { type IntroRoute, Route } from '../../routes';
import { HeroIntro } from '../hero-intro';

vi.mock('../../motion/use-motion-foundation', () => ({
  useMotionFoundation: () => null,
}));

const HERO_CLASSES = [
  '-mt-header',
  'flex',
  'min-h-svh',
  'flex-col',
  'justify-center',
  'pt-header',
];

interface PageProps {
  readonly shown: boolean;
}

const Page = ({ shown }: PageProps) => (
  <MotionProvider>
    {shown ? <HeroIntro>Headline</HeroIntro> : null}
  </MotionProvider>
);

const sectionOf = (container: HTMLElement): Element | null =>
  container.querySelector('section');

describe('HeroIntro (hero R-01, R-02, R-03)', () => {
  it('is the hero section, as high as the small viewport, around its children', () => {
    const { container } = render(
      <HeroIntro>
        <p>Headline</p>
      </HeroIntro>,
    );
    expect(classesOf(sectionOf(container))).toEqual(
      expect.arrayContaining(HERO_CLASSES),
    );
    expect(sectionOf(container)?.textContent).toBe('Headline');
  });

  it('with no provider, plays the intro (R-01)', () => {
    const { container } = render(<HeroIntro>Headline</HeroIntro>);
    expect(classesOf(sectionOf(container))).toContain(IntroClass.Play);
  });

  it('puts intro-play in the server render, so the intro plays with no script (R-02)', () => {
    const html = renderToStaticMarkup(
      <MotionProvider>
        <HeroIntro>Headline</HeroIntro>
      </MotionProvider>,
    );
    expect(html).toContain(IntroClass.Play);
  });

  it('in one provider, the first mount plays and a second mount does not (R-03)', () => {
    const { container, rerender } = render(<Page shown />);
    expect(classesOf(sectionOf(container))).toContain(IntroClass.Play);
    rerender(<Page shown={false} />);
    expect(sectionOf(container)).toBeNull();
    rerender(<Page shown />);
    expect(classesOf(sectionOf(container))).toEqual(HERO_CLASSES);
  });

  it('a new provider, as after a reload, plays again (R-03)', () => {
    const first = render(
      <MotionProvider>
        <HeroIntro>Headline</HeroIntro>
      </MotionProvider>,
    );
    first.unmount();
    const { container } = render(
      <MotionProvider>
        <HeroIntro>Headline</HeroIntro>
      </MotionProvider>,
    );
    expect(classesOf(sectionOf(container))).toContain(IntroClass.Play);
  });

  it('marks / played after it mounts with the intro, and not when it shows complete', () => {
    const markPlayed = vi.fn();
    const { unmount } = render(
      <IntroContext value={{ played: new Set<IntroRoute>(), markPlayed }}>
        <HeroIntro>Headline</HeroIntro>
      </IntroContext>,
    );
    expect(markPlayed.mock.calls).toEqual([[Route.Home]]);
    unmount();
    render(
      <IntroContext
        value={{ played: new Set<IntroRoute>([Route.Home]), markPlayed }}
      >
        <HeroIntro>Headline</HeroIntro>
      </IntroContext>,
    );
    expect(markPlayed).toHaveBeenCalledTimes(1);
  });
});

describe('the decision to play stays while the hero is mounted (hero I-05)', () => {
  it('a set that gains / after the mount does not remove intro-play', () => {
    const markPlayed = vi.fn();
    const { container, rerender } = render(
      <IntroContext value={{ played: new Set<IntroRoute>(), markPlayed }}>
        <HeroIntro>Headline</HeroIntro>
      </IntroContext>,
    );
    rerender(
      <IntroContext
        value={{ played: new Set<IntroRoute>([Route.Home]), markPlayed }}
      >
        <HeroIntro>Headline</HeroIntro>
      </IntroContext>,
    );
    expect(classesOf(sectionOf(container))).toContain(IntroClass.Play);
  });

  it('a set that loses / after the mount does not add intro-play', () => {
    const markPlayed = vi.fn();
    const { container, rerender } = render(
      <IntroContext
        value={{ played: new Set<IntroRoute>([Route.Home]), markPlayed }}
      >
        <HeroIntro>Headline</HeroIntro>
      </IntroContext>,
    );
    rerender(
      <IntroContext value={{ played: new Set<IntroRoute>(), markPlayed }}>
        <HeroIntro>Headline</HeroIntro>
      </IntroContext>,
    );
    expect(classesOf(sectionOf(container))).not.toContain(IntroClass.Play);
  });
});
