import { within } from '@testing-library/dom';
import { usePathname } from 'next/navigation';
import { renderToStaticMarkup } from 'react-dom/server';
import { classesOf, classesOfAll } from '../../__test__/helpers/classes';
import { currentLinkTexts } from '../../__test__/helpers/links';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { localFontMock } from '../../__test__/helpers/local-font';
import { SkipLink } from '../../components/skip-link';
import { PROFILE } from '../../content/profile';
import { LinkLabel, ResumeText } from '../../copy';
import { FOCUS_TARGET_CLASS, FOCUS_TARGET_TAB_INDEX } from '../../focus';
import { StudySlug } from '../../content/studies';
import { MAIN_ID, Route, studyRoute } from '../../routes';
import { SITE_URL } from '../../site';
import { ThemeColor } from '../../theme';

vi.mock('next/font/local', () => ({ default: localFontMock }));
vi.mock('next/navigation', () => ({ usePathname: vi.fn(() => Route.Home) }));

const { routeFocus } = vi.hoisted(() => ({ routeFocus: vi.fn(() => null) }));
vi.mock('../../components/route-focus', () => ({ RouteFocus: routeFocus }));

vi.mock('../../components/skip-link', { spy: true });

const { default: RootLayout, metadata, viewport } = await import('../layout');

const SECURE_PROTOCOL = 'https:';
const PAGE_TEXT = 'the page';

const headerOf = (): HTMLElement =>
  within(renderedDocument().body).getByRole('banner');

const footerOf = (): HTMLElement =>
  within(renderedDocument().body).getByRole('contentinfo');

const navigationOf = (document: Document) =>
  within(within(document.body).getByRole('navigation'));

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
  document.body.setAttribute('class', parsed.body.getAttribute('class') ?? '');
  document.body.innerHTML = parsed.body.innerHTML;
  return document;
};

describe('the root layout', () => {
  it('gives the document lang="en" and the variables of the two fonts', () => {
    const html = renderedDocument().documentElement;
    expect(html.getAttribute('lang')).toBe('en');
    expect(classesOf(html)).toEqual([
      'variable--font-inter',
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

  it('sets a text with no type class of its own in type-body, 15px on 24px, smoothed as on the demo page (index-foundation R-05)', () => {
    expect(classesOf(renderedDocument().body)).toEqual(
      expect.arrayContaining(['type-body', 'antialiased']),
    );
  });

  it('makes body a column of the small viewport height, and main takes the free height, so the footer of a short page is at the bottom (frontend design, Pages)', () => {
    const body = renderedDocument().body;
    expect(classesOf(body)).toEqual([
      'flex',
      'min-h-svh',
      'flex-col',
      'type-body',
      'antialiased',
    ]);
    expect(classesOf(within(body).getByRole('main'))).toContain('flex-1');
    expect(classesOf(within(body).getByRole('contentinfo'))).not.toContain(
      'flex-1',
    );
  });

  it('puts the header, main and the footer straight in body, with no wrapper of a smooth scroll', () => {
    const body = renderedDocument().body;
    expect(Array.from(body.children).map((child) => child.tagName)).toEqual([
      'HEADER',
      'MAIN',
      'FOOTER',
    ]);
  });

  it('gives a page the title template " · Jeff Lagarde", and a page with no title "Jeff Lagarde" (launch-meta R-01)', () => {
    expect(metadata.title).toEqual({
      template: '%s · Jeff Lagarde',
      default: 'Jeff Lagarde',
    });
  });

  it('gives each page the site name, the type website and the large card, and no description (launch-meta R-04)', () => {
    expect(metadata.openGraph).toEqual({
      siteName: 'Jeff Lagarde',
      type: 'website',
    });
    expect(metadata.twitter).toEqual({ card: 'summary_large_image' });
    expect(metadata.description).toBeUndefined();
  });

  it('shows the name of the profile in the title, the top row and the footer (R-04)', () => {
    const document = renderedDocument();
    expect(metadata.title).toEqual(
      expect.objectContaining({ default: PROFILE.name }),
    );
    expect(headerOf().textContent).toContain(PROFILE.name);
    expect(
      within(document.body).getByRole('contentinfo').textContent,
    ).toContain(PROFILE.name);
  });
});

const headingsOn = (pathname: string): ReadonlyArray<string | null> => {
  vi.mocked(usePathname).mockReturnValue(pathname);
  return within(renderedDocument().body)
    .queryAllByRole('heading', { level: 1 })
    .map((heading) => heading.textContent);
};

const classesInHeader = (): ReadonlyArray<string> => {
  const header = headerOf();
  return [...classesOf(header), ...classesOfAll(header, '*').flat()];
};

const FIXED_LAYER_CLASS = /^(fixed|sticky|z-|backdrop-|bg-background\/)/;

describe('the header holds the top row (index-foundation R-06, R-08, R-14, I-07)', () => {
  afterEach(() => {
    vi.mocked(usePathname).mockReturnValue(Route.Home);
  });

  it('has the name and the role, then the navigation Main with Work, Lab and Résumé', () => {
    const header = headerOf();
    expect(header.textContent).toBe(
      [
        LinkLabel.SkipToContent,
        PROFILE.name,
        ResumeText.Role,
        LinkLabel.Work,
        LinkLabel.Lab,
        LinkLabel.Resume,
      ].join(''),
    );
    expect(
      within(header).getByRole('navigation', { name: 'Main' }),
    ).toBeTruthy();
  });

  it('gives the h1 on / only: each other page has its own', () => {
    expect(headingsOn(Route.Home)).toEqual([PROFILE.name]);
    expect(headingsOn(Route.Resume)).toEqual([]);
    expect(headingsOn(studyRoute(StudySlug.Ravel))).toEqual([]);
    expect(headingsOn('/not-a-page')).toEqual([]);
  });

  it('marks no link as current on /, and only Résumé on /resume (resume R-01)', () => {
    const current = (): ReadonlyArray<string | null> =>
      currentLinkTexts(navigationOf(renderedDocument()).getAllByRole('link'));
    expect(current()).toEqual([]);
    vi.mocked(usePathname).mockReturnValue(Route.Resume);
    expect(current()).toEqual([LinkLabel.Resume]);
  });

  it('scrolls with the page: no part of it has a fixed position, a layer, a blur or a translucent fill', () => {
    expect(
      classesInHeader().filter((name) => FIXED_LAYER_CLASS.test(name)),
    ).toEqual([]);
  });
});

describe('the skip link (R-04)', () => {
  it('is the first link of the document and goes to main, which can take the focus', () => {
    const document = renderedDocument();
    const [first] = Array.from(document.body.getElementsByTagName('a'));
    const main = within(document.body).getByRole('main');
    expect(first?.textContent).toBe(LinkLabel.SkipToContent);
    expect(first?.getAttribute('href')).toBe(`#${main.id}`);
    expect(main.getAttribute('tabindex')).toBe(String(FOCUS_TARGET_TAB_INDEX));
    expect(main.id).toBe(MAIN_ID);
    expect(classesOf(main)).toContain(FOCUS_TARGET_CLASS);
  });

  it('is SkipLink, which makes no history entry, and not a plain anchor (backlog item 52 (c))', () => {
    vi.mocked(SkipLink).mockClear();
    renderedDocument();
    expect(SkipLink).toHaveBeenCalledTimes(1);
  });

  it('renders RouteFocus once, which moves the focus to main after a change of route (Next 34)', () => {
    routeFocus.mockClear();
    renderedDocument();
    expect(routeFocus).toHaveBeenCalledTimes(1);
  });

  it('shows only when the keyboard moves to it', () => {
    const [first] = Array.from(
      renderedDocument().body.getElementsByTagName('a'),
    );
    expect(classesOf(first)).toEqual(
      expect.arrayContaining(['-translate-y-20', 'focus:translate-y-0']),
    );
  });

  it('is 44px high, 4px from the top, at the left edge of the column, so it ends where the line of the name starts (index-foundation R-15)', () => {
    const [first] = Array.from(
      renderedDocument().body.getElementsByTagName('a'),
    );
    expect(classesOf(first)).toEqual(
      expect.arrayContaining(['absolute', 'top-1', 'min-h-11', 'rounded-link']),
    );
    expect(
      classesOf(first).filter((name) => /^(\w+:)?(left|px|pl)-/.test(name)),
    ).toEqual([]);
    expect(classesOf(first?.parentElement)).toContain('max-w-column');
    expect(classesOf(headerOf())).toEqual(['relative']);
  });
});

const footerText = (): string | null => footerOf().textContent;

describe('the look of the footer (index-foundation R-10)', () => {
  it('is 96px below main, and does not print', () => {
    expect(classesOf(footerOf())).toEqual(['pt-24', 'print:hidden']);
  });

  it('has a row below a hairline, 20px below it, in the quiet colour, with 96px below and 160px from sm', () => {
    const row = footerOf().querySelector('p')?.parentElement;
    expect(classesOf(row)).toEqual([
      'flex',
      'justify-between',
      'gap-6',
      'border-t',
      'border-border',
      'pt-5',
      'pb-24',
      'text-muted-foreground',
      'sm:pb-40',
    ]);
  });

  it('ends the row with UTC+8 in type-value', () => {
    const [, value] = Array.from(footerOf().querySelectorAll('p'));
    expect(value?.textContent).toBe('UTC+8');
    expect(classesOf(value)).toEqual(['type-value']);
  });
});

describe('the footer (R-05, launch-meta R-11)', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('holds the line of the footer, with the year of the build month', () => {
    expect(footerText()).toBe('© 2026 Jeff LagardeUTC+8');
  });

  it('says 2027 in a build of 2027', () => {
    vi.stubEnv('BUILD_MONTH', '2027-03');
    expect(footerText()).toBe('© 2027 Jeff LagardeUTC+8');
  });
});

describe('print (index-foundation R-13)', () => {
  it('hides the navigation, the skip link and the footer, and leaves the header, whose name prints on /', () => {
    const body = within(renderedDocument().body);
    const [skipLink] = Array.from(document.body.getElementsByTagName('a'));
    expect(
      [
        body.getByRole('navigation'),
        skipLink,
        body.getByRole('contentinfo'),
        body.getByRole('banner'),
      ].map((element) => classesOf(element).includes('print:hidden')),
    ).toEqual([true, true, true, false]);
  });

  it('main has no padding for a header', () => {
    expect(
      classesOf(within(renderedDocument().body).getByRole('main')),
    ).toEqual(['flex-1', FOCUS_TARGET_CLASS]);
  });
});

describe('the viewport (R-12)', () => {
  it('gives the page colour of each theme as theme-color, each with its media, and the two colour schemes (index-foundation R-02)', () => {
    expect(viewport.themeColor).toEqual([
      { media: '(prefers-color-scheme: light)', color: ThemeColor.Light },
      { media: '(prefers-color-scheme: dark)', color: ThemeColor.Dark },
    ]);
    expect(viewport).toMatchObject({ colorScheme: 'light dark' });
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
