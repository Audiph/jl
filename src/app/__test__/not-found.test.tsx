import { render, screen } from '@testing-library/react';
import { classesOf, classListOf } from '../../__test__/helpers/classes';
import { LEAD_TEXT } from '../../__test__/helpers/look';
import { FIRST_SCREEN_BAND } from '../../components/section-band';
import { describe, expect, it } from 'vitest';
import { LinkLabel, NotFoundText } from '../../copy';
import { Route } from '../../routes';
import { socialKeysOf } from '../../__test__/helpers/metadata';
import NotFound, { metadata } from '../not-found';

describe('the metadata of the 404 page (launch-meta R-01, R-02, I-01)', () => {
  it('sets only the title "Page not found": no description, no openGraph, no twitter', () => {
    expect(metadata).toEqual({ title: 'Page not found' });
    expect(socialKeysOf(metadata)).toEqual([]);
  });
});

describe('the 404 page (R-13)', () => {
  it('says the page was not found, as its one H1', () => {
    render(<NotFound />);
    expect(
      screen
        .getAllByRole('heading', { level: 1 })
        .map((heading) => heading.textContent),
    ).toEqual(['Page not found']);
  });

  it('says the address has no page', () => {
    render(<NotFound />);
    expect(screen.getByText(NotFoundText.Body)).toBeTruthy();
  });

  it('links to the home page, with the words of the note', () => {
    render(<NotFound />);
    expect(
      screen.getByRole('link', { name: LinkLabel.GoHome }).getAttribute('href'),
    ).toBe(Route.Home);
    expect(LinkLabel.GoHome).toBe('Go to the home page');
  });
});

describe('the 404 page in the new look (look-pages R-07)', () => {
  it('has the padding of a first screen', () => {
    const { container } = render(<NotFound />);
    expect(classesOf(container.firstElementChild)).toEqual(
      classListOf(FIRST_SCREEN_BAND),
    );
  });

  it('sets the h1 in type-title, the text 16px below in type-lead and muted-foreground at the lead measure, and the link 32px below', () => {
    render(<NotFound />);
    const heading = screen.getByRole('heading', { level: 1 });
    expect(classesOf(heading)).toEqual(['type-title', 'text-balance']);
    expect(classesOf(screen.getByText(NotFoundText.Body))).toEqual([
      'mt-4',
      ...LEAD_TEXT,
    ]);
    expect(
      classesOf(
        screen.getByRole('link', { name: LinkLabel.GoHome }).parentElement,
      ),
    ).toEqual(['mt-8']);
  });
});
