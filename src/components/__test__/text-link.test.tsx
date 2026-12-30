import { render, screen } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { classesOf, transitionClassesOf } from '../../__test__/helpers/classes';
import { describe, expect, it, vi } from 'vitest';
import { ProfileUrl } from '../../content/profile';
import { Glyph } from '../../copy';
import { Route } from '../../routes';
import { TextLink } from '../text-link';

vi.mock('next/link', async (importOriginal) => {
  const { default: NextLink } =
    await importOriginal<typeof import('next/link')>();
  const MarkedLink = (props: ComponentProps<typeof NextLink>) => (
    <NextLink data-next-link="" {...props} />
  );
  return { default: MarkedLink };
});

const PLAIN_HTTP = 'http://example.com/';
const NEXT_LINK_MARK = 'data-next-link';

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

  it('has the colour of the text around it and an underline of that colour at 35%, and on hover --foreground with the full underline (index-foundation R-18)', () => {
    render(<TextLink href={Route.Home}>Home</TextLink>);
    const classes = classesOf(screen.getByRole('link', { name: 'Home' }));
    expect(classes).toEqual(
      expect.arrayContaining([
        'underline',
        'link-underline',
        'decoration-current/35',
        'hover:decoration-current',
        'hover:text-foreground',
        'rounded-link',
      ]),
    );
    expect(classes.filter((name) => name.startsWith('text-'))).toEqual([]);
  });

  it('changes its underline in 150ms on ease, and transitions its colour and its underline only, so the focus outline shows at once (look-pages R-10, D3)', () => {
    render(<TextLink href={Route.Home}>Home</TextLink>);
    const classes = classesOf(screen.getByRole('link', { name: 'Home' }));
    expect(classes).toEqual(
      expect.arrayContaining(['duration-150', 'ease-standard']),
    );
    expect(transitionClassesOf(classes)).toEqual(['transition-link']);
  });

  it('shows its hover at once while it is pressed (index-foundation R-18)', () => {
    render(<TextLink href={Route.Home}>Home</TextLink>);
    expect(classesOf(screen.getByRole('link', { name: 'Home' }))).toEqual(
      expect.arrayContaining([
        'active:text-foreground',
        'active:decoration-current',
        'active:transition-none',
      ]),
    );
  });

  it('makes a hit area of at least 44px by 44px around itself, over both lines of a link that wraps (R-11, resume review)', () => {
    render(<TextLink href={Route.Home}>Home</TextLink>);
    expect(classesOf(screen.getByRole('link', { name: 'Home' }))).toEqual(
      expect.arrayContaining([
        'relative',
        'inline-block',
        'before:size-full',
        'before:absolute',
        'before:min-h-11',
        'before:min-w-11',
      ]),
    );
  });

  it('is a Next.js Link with no download attribute when download is not set', () => {
    render(<TextLink href={Route.Resume}>Read the résumé</TextLink>);
    const link = screen.getByRole('link', { name: 'Read the résumé' });
    expect(link.hasAttribute(NEXT_LINK_MARK)).toBe(true);
    expect(link.hasAttribute('download')).toBe(false);
  });
});

describe('TextLink with download (resume R-07)', () => {
  it('is a plain a element with the download attribute, not a Next.js Link, with the same classes', () => {
    render(
      <>
        <TextLink href={Route.ResumePdf} download>
          Download the PDF
        </TextLink>
        <TextLink href={Route.Resume}>Read the résumé</TextLink>
      </>,
    );
    const download = screen.getByRole('link', { name: 'Download the PDF' });
    const page = screen.getByRole('link', { name: 'Read the résumé' });
    expect(download.tagName).toBe('A');
    expect(download.getAttribute('href')).toBe(Route.ResumePdf);
    expect(download.hasAttribute('download')).toBe(true);
    expect(download.hasAttribute(NEXT_LINK_MARK)).toBe(false);
    expect(page.hasAttribute('download')).toBe(false);
    expect(classesOf(download)).toEqual(classesOf(page));
  });
});
