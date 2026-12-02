import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LinkLabel, NotFoundText } from '../../copy';
import { Route } from '../../routes';
import NotFound from '../not-found';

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
