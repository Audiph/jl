import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { localFontMock } from '../../__test__/helpers/local-font';
import { SITE_URL } from '../../site';

vi.mock('next/font/local', () => ({ default: localFontMock }));

const { default: RootLayout, metadata } = await import('../layout');

const SECURE_PROTOCOL = 'https:';

describe('the root layout', () => {
  it('gives the document lang="en" and holds the page in its body', () => {
    expect(
      renderToStaticMarkup(
        <RootLayout>
          <main>the page</main>
        </RootLayout>,
      ),
    ).toBe(
      '<html lang="en" class="variable--font-archivo variable--font-plex-mono"><head></head><body><main>the page</main></body></html>',
    );
  });

  it('gives the document the title Jeff Lagarde', () => {
    expect(metadata.title).toBe('Jeff Lagarde');
  });
});

describe('the canonical address (R-03)', () => {
  it('is an HTTPS origin, with no path, query or trailing slash', () => {
    const address = new URL(SITE_URL);
    expect(address.protocol).toBe(SECURE_PROTOCOL);
    expect(address.origin).toBe(SITE_URL);
  });

  it('is the metadataBase of every page', () => {
    expect(metadata.metadataBase).toEqual(new URL(SITE_URL));
  });

  it('gives no canonical link to the pages below it, so that the 404 page has none', () => {
    expect(metadata.alternates).toBeUndefined();
  });
});
