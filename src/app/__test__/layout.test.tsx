import { within } from '@testing-library/dom';
import { renderToStaticMarkup } from 'react-dom/server';
import { classesOf } from '../../__test__/helpers/classes';
import { describe, expect, it, vi } from 'vitest';
import { localFontMock } from '../../__test__/helpers/local-font';
import { FooterText, LinkLabel } from '../../copy';
import { Route } from '../../routes';
import { SITE_URL } from '../../site';
import { THEME_COLOR } from '../../theme';

vi.mock('next/font/local', () => ({ default: localFontMock }));
vi.mock('next/navigation', () => ({ usePathname: () => Route.Home }));

const { default: RootLayout, metadata, viewport } = await import('../layout');

const SECURE_PROTOCOL = 'https:';
const PAGE_TEXT = 'the page';

const renderedDocument = (): Document => {
  const parsed = new DOMParser().parseFromString(
    renderToStaticMarkup(
      <RootLayout>
        <p>{PAGE_TEXT}</p>
      </RootLayout>,
    ),
    'text/html',
  );
  document.documentElement.setAttribute(
    'class',
    parsed.documentElement.getAttribute('class') ?? '',
  );
  document.documentElement.setAttribute(
    'lang',
    parsed.documentElement.getAttribute('lang') ?? '',
  );
  document.body.innerHTML = parsed.body.innerHTML;
  return document;
};

describe('the root layout', () => {
  it('gives the document lang="en" and the variables of the two fonts', () => {
    const html = renderedDocument().documentElement;
    expect(html.getAttribute('lang')).toBe('en');
    expect(classesOf(html)).toEqual([
      'variable--font-archivo',
      'variable--font-plex-mono',
    ]);
  });

  it('has the landmarks header, nav, main and footer, with the page in main', () => {
    const body = within(renderedDocument().body);
    expect(body.getByRole('banner')).toBeTruthy();
    expect(body.getByRole('navigation')).toBeTruthy();
    expect(body.getByRole('contentinfo')).toBeTruthy();
    expect(body.getByRole('main').textContent).toBe(PAGE_TEXT);
  });

  it('gives the document the title Jeff Lagarde', () => {
    expect(metadata.title).toBe('Jeff Lagarde');
  });
});

describe('the header (R-03)', () => {
  it('holds the four links, in this order, to these paths', () => {
    const navigation = within(
      within(renderedDocument().body).getByRole('navigation'),
    );
    expect(
      navigation
        .getAllByRole('link')
        .map((link) => [link.textContent, link.getAttribute('href')]),
    ).toEqual([
      [LinkLabel.Home, Route.Home],
      [LinkLabel.Work, Route.Work],
      [LinkLabel.Resume, Route.Resume],
      [LinkLabel.WriteToMe, Route.Contact],
    ]);
  });

  it('marks only the home link as current on /', () => {
    const navigation = within(
      within(renderedDocument().body).getByRole('navigation'),
    );
    expect(
      navigation
        .getAllByRole('link')
        .filter((link) => link.getAttribute('aria-current') === 'page')
        .map((link) => link.textContent),
    ).toEqual([LinkLabel.Home]);
  });

  it('is fixed at the top, one header high, on the layer of the header', () => {
    const header = within(renderedDocument().body).getByRole('banner');
    expect(classesOf(header)).toEqual(
      expect.arrayContaining(['fixed', 'top-0', 'h-header', 'z-header']),
    );
  });
});

describe('the skip link (R-04)', () => {
  it('is the first link of the document and goes to main, which can take the focus', () => {
    const document = renderedDocument();
    const [first] = Array.from(document.body.getElementsByTagName('a'));
    const main = within(document.body).getByRole('main');
    expect(first?.textContent).toBe(LinkLabel.SkipToContent);
    expect(first?.getAttribute('href')).toBe(`#${main.id}`);
    expect(main.getAttribute('tabindex')).toBe('-1');
  });

  it('shows only when the keyboard moves to it', () => {
    const [first] = Array.from(
      renderedDocument().body.getElementsByTagName('a'),
    );
    expect(classesOf(first)).toEqual(
      expect.arrayContaining(['-translate-y-20', 'focus:translate-y-0']),
    );
  });
});

describe('the footer (R-05)', () => {
  it('holds the line of the footer', () => {
    expect(
      within(renderedDocument().body).getByRole('contentinfo').textContent,
    ).toBe(FooterText.Line);
  });
});

describe('the viewport (R-12)', () => {
  it('gives the paper colour as theme-color, and a light colour scheme', () => {
    expect(viewport.themeColor).toBe(THEME_COLOR);
    expect(viewport.colorScheme).toBe('light');
  });

  it('does not lock the zoom', () => {
    expect(viewport.maximumScale).toBeUndefined();
    expect(viewport.userScalable).toBeUndefined();
  });
});

describe('the canonical address (R-03 of deploy)', () => {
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
