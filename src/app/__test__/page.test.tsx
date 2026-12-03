import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { classesOf } from '../../__test__/helpers/classes';
import { renderToStaticMarkup } from 'react-dom/server';
import { HeroText, LinkLabel, WorkText } from '../../copy';
import { MotionClass } from '../../motion/settings';
import { Route, SectionId } from '../../routes';
import { CONTACT_ADDRESS } from '../../site';
import HomePage, { metadata } from '../page';

const SHORT_HEADLINE = 'Three plain words';

describe('the hero of the home page (R-06)', () => {
  it('has one H1, the headline', () => {
    render(<HomePage />);
    expect(
      screen
        .getAllByRole('heading', { level: 1 })
        .map((heading) => heading.textContent),
    ).toEqual([HeroText.Headline]);
  });

  it('measures the headline with a dimension line: 13 words', () => {
    render(<HomePage />);
    expect(screen.getByText('13 words')).toBeTruthy();
  });

  it('has the body, then the button to the contact address and the link to the résumé', () => {
    render(<HomePage />);
    expect(screen.getByText(HeroText.Body)).toBeTruthy();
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
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      SHORT_HEADLINE,
    );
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
