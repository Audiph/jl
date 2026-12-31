import { render, screen } from '@testing-library/react';
import { childClassesOf, classesOf } from '../../__test__/helpers/classes';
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

describe('the look of the 404 page (index-pages R-10, R-25)', () => {
  it('starts 40px below the top row, in the column', () => {
    const { container } = render(<NotFound />);
    expect(container.children).toHaveLength(1);
    expect(classesOf(container.firstElementChild)).toEqual(['pt-10']);
    expect(classesOf(container.firstElementChild?.firstElementChild)).toContain(
      'max-w-column',
    );
  });

  it('has the title at weight 500 in the colour of the page, the text directly below it and the link 24px below the text, the two in the quiet colour', () => {
    render(<NotFound />);
    const title = screen.getByRole('heading', { level: 1 });
    const column = title.parentElement;
    expect(childClassesOf(column)).toEqual([
      ['font-medium'],
      ['text-muted-foreground'],
      ['mt-6', 'text-muted-foreground'],
    ]);
    expect(
      Array.from(column?.children ?? [], (part) => part.textContent),
    ).toEqual([NotFoundText.Title, NotFoundText.Body, LinkLabel.GoHome]);
  });
});
