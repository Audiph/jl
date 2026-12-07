import { existsSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { SITE_URL } from '../src/site.ts';
import { HTML_FILE, OUT_FOLDER } from './check-script-budget.ts';
import { ExitCode } from './exit-code.ts';
import { filesMatching } from './files.ts';
import { MetaFile } from './meta-files.ts';
import { errorAnnotation } from './report.ts';

export const CheckId = {
  Files: 'R-04 to R-07',
  Tags: 'I-01',
  Addresses: 'I-02',
  Robots: 'R-07',
} as const;
export type CheckId = (typeof CheckId)[keyof typeof CheckId];

export const ExportFile = {
  Robots: 'robots.txt',
  Sitemap: 'sitemap.xml',
  ShareImage: MetaFile.ShareImage,
  Favicon: MetaFile.Favicon,
  AppleIcon: MetaFile.AppleIcon,
} as const;
export type ExportFile = (typeof ExportFile)[keyof typeof ExportFile];

export const NotPage = {
  NotFound: '404.html',
  NextNotFound: '_not-found.html',
} as const;
export type NotPage = (typeof NotPage)[keyof typeof NotPage];

const NOT_PAGES: ReadonlyArray<string> = Object.values(NotPage);

export const SocialTag = {
  OpenGraphImage: 'og:image',
  SiteName: 'og:site_name',
  Card: 'twitter:card',
  TwitterImage: 'twitter:image',
} as const;
export type SocialTag = (typeof SocialTag)[keyof typeof SocialTag];

export interface MetadataProblem {
  readonly id: CheckId;
  readonly message: string;
}

const INDEX_PAGE = /(^|\/)index$/;
const URL_SEPARATOR = '/';
const CANONICAL_LINK = /<link\b[^>]*\brel="canonical"[^>]*>/;
const HREF = /\bhref="([^"]*)"/;
const SITEMAP_ADDRESS = /<loc>([^<]*)<\/loc>/g;
const ROBOTS_SITEMAP = /^sitemap:\s*(\S+)\s*$/gim;

const metaTag = (tag: SocialTag): RegExp =>
  new RegExp(`<meta\\b[^>]*\\b(property|name)="${tag}"[^>]*\\bcontent="[^"]+"`);

export const missingFile = (file: string): string =>
  `${join(OUT_FOLDER, file)} is missing from the export`;

export const missingTag = (address: string, tag: SocialTag): string =>
  `${address} has no ${tag}: no page and no layout below the root may set openGraph or twitter`;

export const noCanonical = (address: string): string =>
  `${address} has no canonical link: its page sets alternates.canonical`;

export const wrongCanonical = (address: string, canonical: string): string =>
  `${address} has the canonical link ${canonical}, not its own address`;

export const notInSitemap = (address: string): string =>
  `${address} is a page of the export and is not in ${ExportFile.Sitemap}: add it to src/app/sitemap.ts`;

export const noPage = (address: string): string =>
  `${address} is in ${ExportFile.Sitemap} and is not a page of the export`;

export const robotsWithoutSitemap = (sitemap: string): string =>
  `${ExportFile.Robots} does not name the sitemap ${sitemap}`;

export const pagesChecked = (count: number): string =>
  `${count} pages: each has its canonical link and its social tags, and the sitemap lists them all and no other address`;

export const sameAddress = (first: string, second: string): boolean =>
  URL.canParse(first) &&
  URL.canParse(second) &&
  new URL(first).href === new URL(second).href;

export const pageAddress = (file: string, siteUrl: string): string => {
  const path = file
    .split(sep)
    .join(URL_SEPARATOR)
    .replace(HTML_FILE, '')
    .replace(INDEX_PAGE, '');
  return new URL(`${URL_SEPARATOR}${path}`, siteUrl).href;
};

interface ExportPage {
  readonly address: string;
  readonly html: string;
}

const pagesOf = (
  outFolder: string,
  siteUrl: string,
): ReadonlyArray<ExportPage> =>
  filesMatching(outFolder, HTML_FILE)
    .map((path) => relative(outFolder, path))
    .filter((file) => !NOT_PAGES.includes(file))
    .map((file) => ({
      address: pageAddress(file, siteUrl),
      html: readFileSync(join(outFolder, file), 'utf8'),
    }));

const canonicalOf = (html: string): string | undefined => {
  const link = CANONICAL_LINK.exec(html)?.[0];
  return link === undefined ? undefined : HREF.exec(link)?.[1];
};

const canonicalProblems = (
  page: ExportPage,
): ReadonlyArray<MetadataProblem> => {
  const canonical = canonicalOf(page.html);
  if (canonical === undefined)
    return [{ id: CheckId.Addresses, message: noCanonical(page.address) }];
  return sameAddress(canonical, page.address)
    ? []
    : [
        {
          id: CheckId.Addresses,
          message: wrongCanonical(page.address, canonical),
        },
      ];
};

const tagProblems = (page: ExportPage): ReadonlyArray<MetadataProblem> =>
  Object.values(SocialTag)
    .filter((tag) => !metaTag(tag).test(page.html))
    .map((tag) => ({
      id: CheckId.Tags,
      message: missingTag(page.address, tag),
    }));

const listedAddresses = (sitemap: string): ReadonlyArray<string> =>
  Array.from(sitemap.matchAll(SITEMAP_ADDRESS), ([, address]) => address ?? '');

const sitemapProblems = (
  pages: ReadonlyArray<ExportPage>,
  listed: ReadonlyArray<string>,
): ReadonlyArray<MetadataProblem> => [
  ...pages
    .filter(
      (page) => !listed.some((address) => sameAddress(address, page.address)),
    )
    .map((page) => ({
      id: CheckId.Addresses,
      message: notInSitemap(page.address),
    })),
  ...listed
    .filter(
      (address) => !pages.some((page) => sameAddress(address, page.address)),
    )
    .map((address) => ({ id: CheckId.Addresses, message: noPage(address) })),
];

const robotsProblems = (
  robots: string,
  siteUrl: string,
): ReadonlyArray<MetadataProblem> => {
  const sitemap = new URL(ExportFile.Sitemap, siteUrl).href;
  const named = Array.from(
    robots.matchAll(ROBOTS_SITEMAP),
    ([, address]) => address ?? '',
  );
  return named.some((address) => sameAddress(address, sitemap))
    ? []
    : [{ id: CheckId.Robots, message: robotsWithoutSitemap(sitemap) }];
};

export interface MetadataReport {
  readonly pages: number;
  readonly problems: ReadonlyArray<MetadataProblem>;
}

export const checkMetadata = (
  outFolder: string,
  siteUrl: string,
): MetadataReport => {
  const missing = Object.values(ExportFile).filter(
    (file) => !existsSync(join(outFolder, file)),
  );
  if (missing.length > 0)
    return {
      pages: 0,
      problems: missing.map((file) => ({
        id: CheckId.Files,
        message: missingFile(file),
      })),
    };
  const pages = pagesOf(outFolder, siteUrl);
  return {
    pages: pages.length,
    problems: [
      ...pages.flatMap((page) => [
        ...canonicalProblems(page),
        ...tagProblems(page),
      ]),
      ...sitemapProblems(
        pages,
        listedAddresses(
          readFileSync(join(outFolder, ExportFile.Sitemap), 'utf8'),
        ),
      ),
      ...robotsProblems(
        readFileSync(join(outFolder, ExportFile.Robots), 'utf8'),
        siteUrl,
      ),
    ],
  };
};

const main = (): ExitCode => {
  const report = checkMetadata(join(process.cwd(), OUT_FOLDER), SITE_URL);
  report.problems.forEach((problem) =>
    console.log(errorAnnotation(problem.id, problem.message)),
  );
  if (report.problems.length > 0) return ExitCode.Failure;
  console.log(pagesChecked(report.pages));
  return ExitCode.Success;
};

if (import.meta.main) process.exit(main());
