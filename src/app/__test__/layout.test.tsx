import { within } from '@testing-library/dom';
import { usePathname } from 'next/navigation';
import { renderToStaticMarkup } from 'react-dom/server';
import { classesOf } from '../../__test__/helpers/classes';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { localFontMock } from '../../__test__/helpers/local-font';
import { PROFILE } from '../../content/profile';
import { LinkLabel } from '../../copy';
import { MAIN_ID, Route } from '../../routes';
import { SITE_URL } from '../../site';
import { THEME_COLOR } from '../../theme';

vi.mock('next/font/local', () => ({ default: localFontMock }));
vi.mock('next/navigation', () => ({ usePathname: vi.fn(() => Route.Home) }));

const { routeFocus } = vi.hoisted(() => ({ routeFocus: vi.fn(() => null) }));
vi.mock('../../components/route-focus', () => ({ RouteFocus: routeFocus }));

const { default: RootLayout, metadata, viewport } = await import('../layout');

const SECURE_PROTOCOL = 'https:';
const PAGE_TEXT = 'the page';

interface HeaderLink {
  readonly name: LinkLabel;
  readonly href: Route;
}

const HEADER_LINKS: ReadonlyArray<HeaderLink> = [
  { name: LinkLabel.Home, href: Route.Home },
  { name: LinkLabel.Work, href: Route.Work },
  { name: LinkLabel.Resume, href: Route.Resume },
  { name: LinkLabel.WriteToMe, href: Route.Contact },
];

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
  document.body.innerHTML = parsed.body.innerHTML;
  return document;
};

const BODY_CLASS = /<body class="([^"]*)"/;

const bodyClassesOf = (): ReadonlyArray<string> =>
  (
    BODY_CLASS.exec(
      renderToStaticMarkup(
        <RootLayout>
          <p>{PAGE_TEXT}</p>
        </RootLayout>,
      ),
    )?.[1] ?? ''
  ).split(' ');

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

  it('sets a text with no type class of its own in type-body, 16px on 24px (look-home R-02)', () => {
    expect(bodyClassesOf()).toContain('type-body');
  });

  it('makes body a column of the small viewport height, and main takes the free height, so the footer of a short page is at the bottom (frontend design, Pages)', () => {
    expect(bodyClassesOf()).toEqual([
      'flex',
      'min-h-svh',
      'flex-col',
      'type-body',
    ]);
    const body = renderedDocument().body;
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

  it('shows the name of the profile in the title, the home link and the footer (R-04)', () => {
    const document = renderedDocument();
    expect(metadata.title).toEqual(
      expect.objectContaining({ default: PROFILE.name }),
    );
    expect(
      navigationOf(document).getByRole('link', { name: PROFILE.name }),
    ).toBeTruthy();
    expect(
      within(document.body).getByRole('contentinfo').textContent,
    ).toContain(PROFILE.name);
  });
});

describe('the header (R-03)', () => {
  it('holds the four links, in this order, named for a screen reader, to these paths', () => {
    const navigation = navigationOf(renderedDocument());
    const named = HEADER_LINKS.map(({ name }) =>
      navigation.getByRole('link', { name }),
    );
    expect(navigation.getAllByRole('link')).toEqual(named);
    expect(named.map((link) => link.getAttribute('href'))).toEqual(
      HEADER_LINKS.map(({ href }) => href),
    );
  });

  it('marks only the home link as current on /', () => {
    const navigation = navigationOf(renderedDocument());
    expect(
      navigation
        .getAllByRole('link')
        .filter((link) => link.getAttribute('aria-current') === 'page'),
    ).toEqual([navigation.getByRole('link', { name: LinkLabel.Home })]);
  });

  it('marks only the link Résumé as current on /resume (resume R-01)', () => {
    vi.mocked(usePathname).mockReturnValue(Route.Resume);
    const navigation = navigationOf(renderedDocument());
    expect(
      navigation
        .getAllByRole('link')
        .filter((link) => link.getAttribute('aria-current') === 'page'),
    ).toEqual([navigation.getByRole('link', { name: LinkLabel.Resume })]);
  });

  it('names the home link Jeff Lagarde, with JL shown below xs (tokens-followup R-01)', () => {
    const navigation = navigationOf(renderedDocument());
    const home = navigation.getByRole('link', { name: LinkLabel.Home });
    expect(home.getAttribute('href')).toBe(Route.Home);
    expect(
      within(home).getByText(LinkLabel.HomeShort).getAttribute('aria-hidden'),
    ).toBe('true');
    expect(
      navigation.queryByRole('link', { name: LinkLabel.HomeShort }),
    ).toBeNull();
  });

  it('is fixed at the top, one header high, on the layer of the header', () => {
    expect(classesOf(headerOf())).toEqual(
      expect.arrayContaining(['fixed', 'top-0', 'h-header', 'z-header']),
    );
  });
});

const MUTED_TEXT = 'text-muted-foreground';
const SOLID_VARIANT = 'solid-header:';

describe('the header of the new look (look-foundation R-06, R-07, I-03)', () => {
  it('is the paper at 80% with the blur of the header, and no hairline', () => {
    const classes = classesOf(headerOf());
    expect(classes).toEqual(
      expect.arrayContaining(['bg-background/80', 'backdrop-blur-header']),
    );
    expect(classes.filter((name) => name.startsWith('border'))).toEqual([]);
  });

  it('is solid with a hairline in --border and no blur under less transparency or more contrast', () => {
    expect(
      classesOf(headerOf()).filter((name) => name.startsWith(SOLID_VARIANT)),
    ).toEqual([
      'solid-header:border-b',
      'solid-header:border-border',
      'solid-header:bg-background',
      'solid-header:backdrop-blur-none',
    ]);
  });

  it('holds no text in --muted-foreground, which is 4.54:1 over a black picture', () => {
    const header = headerOf();
    expect(
      [header, ...Array.from(header.querySelectorAll('*'))].filter((element) =>
        classesOf(element).includes(MUTED_TEXT),
      ),
    ).toEqual([]);
  });

  it('pulls the row of links out by the padding of a link, 12px on each side', () => {
    expect(classesOf(headerOf().querySelector('ul'))).toEqual([
      '-mx-3',
      'flex',
      'items-center',
    ]);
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
    expect(main.id).toBe(MAIN_ID);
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

  it('is set in type-body, 16px on 24px, and in no class of the built scale (look-pages)', () => {
    const [first] = Array.from(
      renderedDocument().body.getElementsByTagName('a'),
    );
    expect(classesOf(first)).toContain('type-body');
    expect(classesOf(first)).not.toContain('text-body');
  });
});

const footerText = (): string | null => footerOf().textContent;

describe('the footer of the new look (look-foundation R-09)', () => {
  it('shows its line in type-small and --muted-foreground, 32px above and below', () => {
    const line = footerOf().querySelector('p');
    expect(classesOf(line)).toEqual([
      'py-8',
      'type-small',
      'text-muted-foreground',
    ]);
  });

  it('has no hairline', () => {
    const footer = footerOf();
    expect(
      [footer, ...Array.from(footer.querySelectorAll('*'))].flatMap((element) =>
        classesOf(element).filter((name) => name.startsWith('border')),
      ),
    ).toEqual([]);
  });
});

describe('the footer (R-05, launch-meta R-11)', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('holds the line of the footer, with the year of the build month', () => {
    expect(footerText()).toBe(
      '© 2026 Jeff Lagarde. The code of this site is public to read.',
    );
  });

  it('says 2027 in a build of 2027', () => {
    vi.stubEnv('BUILD_MONTH', '2027-03');
    expect(footerText()).toBe(
      '© 2027 Jeff Lagarde. The code of this site is public to read.',
    );
  });
});

describe('print (resume R-08)', () => {
  it('hides the header, the skip link and the footer, and gives main no top padding', () => {
    const body = within(renderedDocument().body);
    const [skipLink] = Array.from(document.body.getElementsByTagName('a'));
    expect(
      [body.getByRole('banner'), skipLink, body.getByRole('contentinfo')].map(
        (element) => classesOf(element).includes('print:hidden'),
      ),
    ).toEqual([true, true, true]);
    expect(classesOf(body.getByRole('main'))).toEqual(
      expect.arrayContaining(['pt-header', 'print:pt-0']),
    );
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
