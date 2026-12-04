import { render, screen } from '@testing-library/react';
import { classesOf } from '../../__test__/helpers/classes';
import { describe, expect, it } from 'vitest';
import { ProfileUrl } from '../../content/profile';
import { Glyph } from '../../copy';
import { Route } from '../../routes';
import { TextLink } from '../text-link';

const PLAIN_HTTP = 'http://example.com/';

describe('TextLink (R-08)', () => {
  it('links to a page of the site in the same tab, with no arrow', () => {
    render(<TextLink href={Route.Resume}>Read the résumé</TextLink>);
    const link = screen.getByRole('link', { name: 'Read the résumé' });
    expect(link.getAttribute('href')).toBe(Route.Resume);
    expect(link.hasAttribute('target')).toBe(false);
    expect(link.textContent).not.toContain(Glyph.ExternalLink);
  });

  it.each([ProfileUrl.GitHub, PLAIN_HTTP])(
    'shows the arrow after an external link to %s, hidden from a screen reader, in the same tab',
    (href) => {
      render(<TextLink href={href}>GitHub</TextLink>);
      const link = screen.getByRole('link', { name: 'GitHub' });
      expect(link.getAttribute('href')).toBe(href);
      expect(link.hasAttribute('target')).toBe(false);
      const arrow = screen.getByText(Glyph.ExternalLink);
      expect(arrow.getAttribute('aria-hidden')).toBe('true');
      expect(arrow.classList).toContain('font-mono');
      expect(link.textContent).toBe(`GitHub${Glyph.ExternalLink}`);
    },
  );

  it('has its underline in muted-foreground, and in foreground on hover', () => {
    render(<TextLink href={Route.Home}>Home</TextLink>);
    expect(classesOf(screen.getByRole('link', { name: 'Home' }))).toEqual(
      expect.arrayContaining([
        'underline',
        'link-underline',
        'decoration-muted-foreground',
        'hover:decoration-foreground',
      ]),
    );
  });

  it('shows the underline of its hover at once while it is pressed (tokens-followup R-06)', () => {
    render(<TextLink href={Route.Home}>Home</TextLink>);
    expect(classesOf(screen.getByRole('link', { name: 'Home' }))).toEqual(
      expect.arrayContaining([
        'active:decoration-foreground',
        'active:transition-none',
      ]),
    );
  });

  it('makes a hit area of at least 44px by 44px around itself (R-11)', () => {
    render(<TextLink href={Route.Home}>Home</TextLink>);
    expect(classesOf(screen.getByRole('link', { name: 'Home' }))).toEqual(
      expect.arrayContaining([
        'relative',
        'before:absolute',
        'before:min-h-11',
        'before:min-w-11',
      ]),
    );
  });
});
