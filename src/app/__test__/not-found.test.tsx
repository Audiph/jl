import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import NotFound from '../not-found';

describe('the 404 page', () => {
  it('says the page was not found, as its one H1', () => {
    render(<NotFound />);
    expect(
      screen
        .getAllByRole('heading', { level: 1 })
        .map((heading) => heading.textContent),
    ).toEqual(['Page not found']);
  });

  it('links back to the home page', () => {
    render(<NotFound />);
    expect(
      screen
        .getByRole('link', { name: 'Back to the home page' })
        .getAttribute('href'),
    ).toBe('/');
  });
});
