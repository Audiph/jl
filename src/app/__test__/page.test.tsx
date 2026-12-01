import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import HomePage from '../page';

describe('the home page', () => {
  it('has one H1, the name, and the role under it', () => {
    render(<HomePage />);
    expect(
      screen
        .getAllByRole('heading', { level: 1 })
        .map((heading) => heading.textContent),
    ).toEqual(['Jeff Lagarde']);
    expect(screen.getByText('Full stack software engineer')).toBeTruthy();
  });
});
