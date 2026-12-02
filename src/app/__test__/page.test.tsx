import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { classesOf } from '../../__test__/helpers/classes';
import { HeroText, LinkLabel } from '../../copy';
import { Route } from '../../routes';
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
