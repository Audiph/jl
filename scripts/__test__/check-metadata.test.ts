import { describe, expect, it } from 'vitest';
import { SITE_URL } from '../../src/site.ts';
import {
  checkMetadata,
  CheckId,
  ExportFile,
  missingFile,
  missingTag,
  noCanonical,
  noPage,
  notInSitemap,
  pageAddress,
  robotsWithoutSitemap,
  sameAddress,
  SocialTag,
  wrongCanonical,
} from '../check-metadata.ts';
import { folderWith } from './helpers/files.ts';

const FOLDER_PREFIX = 'jl-check-metadata-';
const ROOT = `${SITE_URL}/`;
const RAVEL = `${SITE_URL}/work/ravel`;
const RESUME = `${SITE_URL}/resume`;

const SOCIAL_TAGS = [
  `<meta property="og:site_name" content="Jeff Lagarde"/>`,
  `<meta property="og:image" content="${SITE_URL}/opengraph-image.png?a"/>`,
  `<meta name="twitter:card" content="summary_large_image"/>`,
  `<meta name="twitter:image" content="${SITE_URL}/opengraph-image.png?a"/>`,
].join('');

const pageHtml = (canonical: string | undefined, tags = SOCIAL_TAGS): string =>
  `<html><head>${canonical === undefined ? '' : `<link rel="canonical" href="${canonical}"/>`}${tags}</head><body></body></html>`;

const sitemapOf = (addresses: ReadonlyArray<string>): string =>
  `<?xml version="1.0"?><urlset>${addresses.map((address) => `<url><loc>${address}</loc></url>`).join('')}</urlset>`;

const ROBOTS = `User-Agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`;

const GOOD_EXPORT: Readonly<Record<string, string>> = {
  'index.html': pageHtml(SITE_URL),
  'resume.html': pageHtml(RESUME),
  'work/ravel.html': pageHtml(RAVEL),
  '404.html': pageHtml(undefined, ''),
  '_not-found.html': pageHtml(undefined, ''),
  [ExportFile.Sitemap]: sitemapOf([ROOT, RAVEL, RESUME]),
  [ExportFile.Robots]: ROBOTS,
  [ExportFile.ShareImage]: 'png',
  [ExportFile.Favicon]: 'ico',
  [ExportFile.AppleIcon]: 'png',
};

const exportWith = (
  changes: Readonly<Record<string, string>> = {},
  removed: ReadonlyArray<string> = [],
): string =>
  folderWith(
    FOLDER_PREFIX,
    Object.fromEntries(
      Object.entries({ ...GOOD_EXPORT, ...changes }).filter(
        ([path]) => !removed.includes(path),
      ),
    ),
  );

const messagesOf = (folder: string): ReadonlyArray<string> =>
  checkMetadata(folder, SITE_URL).problems.map((problem) => problem.message);

describe('the address of a page of the export', () => {
  it.each([
    ['index.html', ROOT],
    ['resume.html', RESUME],
    ['work/ravel.html', RAVEL],
    ['work/index.html', `${SITE_URL}/work`],
  ])('%s is %s', (file, address) => {
    expect(pageAddress(file, SITE_URL)).toBe(address);
  });

  it('takes the two forms of the root as equal, and no other pair', () => {
    expect(sameAddress(SITE_URL, ROOT)).toBe(true);
    expect(sameAddress(RESUME, `${RESUME}/`)).toBe(false);
    expect(sameAddress('not an address', 'not an address')).toBe(false);
  });
});

describe('check-metadata: a good export', () => {
  it('finds nothing, counts the pages, and leaves out the two 404 pages', () => {
    expect(checkMetadata(exportWith(), SITE_URL)).toEqual({
      pages: 3,
      problems: [],
    });
  });
});

describe('check-metadata: the files of the export (R-04 to R-07)', () => {
  it.each(Object.values(ExportFile))('names %s when it is missing', (file) => {
    expect(checkMetadata(exportWith({}, [file]), SITE_URL)).toEqual({
      pages: 0,
      problems: [{ id: CheckId.Files, message: missingFile(file) }],
    });
  });

  it('names robots.txt when it does not give the address of the sitemap', () => {
    expect(
      messagesOf(
        exportWith({ [ExportFile.Robots]: 'User-Agent: *\nAllow: /\n' }),
      ),
    ).toEqual([robotsWithoutSitemap(`${SITE_URL}/sitemap.xml`)]);
  });
});

describe('check-metadata: the social tags (I-01)', () => {
  it('names the page with no og:image', () => {
    expect(
      messagesOf(
        exportWith({
          'resume.html': pageHtml(
            RESUME,
            SOCIAL_TAGS.replace(/<meta property="og:image"[^>]*>/, ''),
          ),
        }),
      ),
    ).toEqual([missingTag(RESUME, SocialTag.OpenGraphImage)]);
  });

  it('names the page with no twitter:image', () => {
    expect(
      messagesOf(
        exportWith({
          'work/ravel.html': pageHtml(
            RAVEL,
            SOCIAL_TAGS.replace(/<meta name="twitter:image"[^>]*>/, ''),
          ),
        }),
      ),
    ).toEqual([missingTag(RAVEL, SocialTag.TwitterImage)]);
  });

  it('names each of the four tags that a page lost with its layout', () => {
    expect(
      messagesOf(exportWith({ 'resume.html': pageHtml(RESUME, '') })),
    ).toEqual(Object.values(SocialTag).map((tag) => missingTag(RESUME, tag)));
  });
});

describe('check-metadata: the pages and the sitemap agree (I-02)', () => {
  it('names a page that is not in the sitemap', () => {
    expect(
      messagesOf(
        exportWith({ [ExportFile.Sitemap]: sitemapOf([ROOT, RESUME]) }),
      ),
    ).toEqual([notInSitemap(RAVEL)]);
  });

  it('names an address in the sitemap with no page', () => {
    const extra = `${SITE_URL}/work/other`;
    expect(
      messagesOf(
        exportWith({
          [ExportFile.Sitemap]: sitemapOf([ROOT, RAVEL, RESUME, extra]),
        }),
      ),
    ).toEqual([noPage(extra)]);
  });

  it('names a canonical link to another address', () => {
    expect(messagesOf(exportWith({ 'resume.html': pageHtml(RAVEL) }))).toEqual([
      wrongCanonical(RESUME, RAVEL),
    ]);
  });

  it('names a page with no canonical link', () => {
    expect(
      messagesOf(exportWith({ 'work/ravel.html': pageHtml(undefined) })),
    ).toEqual([noCanonical(RAVEL)]);
  });

  it('names the capture pages of a build with JL_META_IMAGES=1', () => {
    expect(
      messagesOf(
        exportWith({
          'meta-images/share.html': pageHtml(undefined),
        }),
      ),
    ).toEqual([
      noCanonical(`${SITE_URL}/meta-images/share`),
      notInSitemap(`${SITE_URL}/meta-images/share`),
    ]);
  });

  it('takes the root with and without its last slash as one address', () => {
    expect(
      messagesOf(
        exportWith({
          'index.html': pageHtml(ROOT),
          [ExportFile.Sitemap]: sitemapOf([SITE_URL, RAVEL, RESUME]),
        }),
      ),
    ).toEqual([]);
  });
});
