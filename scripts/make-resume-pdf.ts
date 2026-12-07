import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { formatCount } from '../src/format.ts';
import { SITE_URL } from '../src/site.ts';
import { ExitCode } from './exit-code.ts';
import {
  BASE64,
  type ChromeParts,
  type ChromeRun,
  type ChromeTab,
  chromePathOf,
  ChromeStep,
  DevTools,
  fail,
  Media,
  openPage,
  type PageServer,
  type RunProblem,
  STEP_TIME_LIMIT_MS,
  startChrome,
  startFolderServer,
  stepStopped as sharedStepStopped,
  stopAt as sharedStopAt,
  type Stoppable,
  within as sharedWithin,
  withServerAndChrome,
  writeInOrder,
} from './local-chrome.ts';
import { messageOf } from './report.ts';
import {
  RESUME_HTML,
  RESUME_PAGE,
  RESUME_PDF,
  RESUME_STAMP,
  pageText,
  sha256,
  stampJson,
} from './resume-pdf.ts';

export const Step = {
  ...ChromeStep,
  Page: 'step 4, open the page',
  Links: 'step 5, check the links',
  Print: 'step 6, print the PDF',
  Write: 'step 7, write the files',
} as const;
export type Step = (typeof Step)[keyof typeof Step];

const stepStopped: (step: Step, message: string) => string = sharedStepStopped;
const stopAt: (step: Step, message: string) => never = sharedStopAt;
const within: <Result>(
  step: Step,
  limitMs: number,
  work: Promise<Result>,
) => Promise<Result> = sharedWithin;

export const ResumePdfError = {
  NotAList: 'the page did not return a list of addresses',
  NoPdfData: 'Chrome returned no PDF data',
} as const;
export type ResumePdfError =
  (typeof ResumePdfError)[keyof typeof ResumePdfError];

export const PRINT_OPTIONS = {
  preferCSSPageSize: true,
  printBackground: false,
  displayHeaderFooter: false,
  generateTaggedPDF: true,
  generateDocumentOutline: true,
} as const;

export const missingPage = (path: string): string =>
  `${path} is missing: run npm run build first.`;

export const localLinksFound = (links: ReadonlyArray<string>): string =>
  stepStopped(
    Step.Links,
    `the PDF would link to the local server: ${links.join(', ')}`,
  );

export const stampNotRenamed = (message: string): string =>
  `${RESUME_PDF} is new and ${RESUME_STAMP} is not, so the two disagree: run the script again. ${message}`;

export const pdfWritten = (written: WrittenPdf): string =>
  `Wrote ${written.pdf}, ${formatCount(written.bytes)} bytes, and ${written.stamp}`;

export interface ChromePage extends Stoppable {
  readonly open: (url: string) => Promise<void>;
  readonly linkAddresses: (siteUrl: string) => Promise<ReadonlyArray<string>>;
  readonly print: () => Promise<Uint8Array>;
}

export type RunParts = ChromeParts<ChromePage>;

export interface RunOptions extends ChromeRun {
  readonly siteUrl: string;
}

export interface WrittenPdf {
  readonly pdf: string;
  readonly stamp: string;
  readonly bytes: number;
}

export const localLinks = (
  addresses: ReadonlyArray<string>,
  localOrigin: string,
): ReadonlyArray<string> =>
  addresses.filter(
    (address) =>
      URL.canParse(address) && new URL(address).origin === localOrigin,
  );

const writeFiles = (
  root: string,
  pdf: Uint8Array,
  text: string,
): WrittenPdf => {
  try {
    writeInOrder(
      root,
      [
        { path: RESUME_PDF, content: pdf },
        { path: RESUME_STAMP, content: stampJson({ text, pdf: sha256(pdf) }) },
      ],
      (left, message) =>
        left.includes(RESUME_PDF) ? message : stampNotRenamed(message),
    );
    return { pdf: RESUME_PDF, stamp: RESUME_STAMP, bytes: pdf.byteLength };
  } catch (error) {
    return stopAt(Step.Write, messageOf(error));
  }
};

const printAndWrite = async (
  options: RunOptions,
  server: PageServer,
  chrome: ChromePage,
  html: string,
): Promise<WrittenPdf | RunProblem> => {
  const { root, siteUrl, timeLimitMs } = options;
  await within(
    Step.Page,
    timeLimitMs,
    chrome.open(`${server.origin}${RESUME_PAGE}`),
  );
  const local = localLinks(
    await within(Step.Links, timeLimitMs, chrome.linkAddresses(siteUrl)),
    server.origin,
  );
  if (local.length > 0) return { problem: localLinksFound(local) };
  const pdf = await within(Step.Print, timeLimitMs, chrome.print());
  return writeFiles(root, pdf, pageText(html));
};

export const makeResumePdf = async (
  options: RunOptions,
  parts: RunParts,
): Promise<WrittenPdf | RunProblem> => {
  const page = join(options.root, RESUME_HTML);
  if (!existsSync(page)) return { problem: missingPage(RESUME_HTML) };
  return withServerAndChrome(options, parts, (server, chrome) =>
    printAndWrite(options, server, chrome, readFileSync(page, 'utf8')),
  );
};

const rewriteAndReadLinks = (siteUrl: string): ReadonlyArray<string> => {
  Array.from(document.querySelectorAll('a[href^="/"]')).forEach((link) =>
    link.setAttribute('href', `${siteUrl}${link.getAttribute('href')}`),
  );
  return Array.from(document.querySelectorAll('a'))
    .filter((link) => link.getClientRects().length > 0)
    .map((link) => link.href);
};

const isAddressList = (value: unknown): value is ReadonlyArray<string> =>
  Array.isArray(value) && value.every((item) => typeof item === 'string');

export const pageOf = (tab: ChromeTab): ChromePage => ({
  open: (url) => openPage(tab, url, Media.Print),
  linkAddresses: async (siteUrl) => {
    const addresses = await tab.evaluate(
      `(${rewriteAndReadLinks.toString()})(${JSON.stringify(siteUrl)})`,
    );
    return isAddressList(addresses) ? addresses : fail(ResumePdfError.NotAList);
  },
  print: async () => {
    const printed = await tab.send(DevTools.PrintToPdf, PRINT_OPTIONS);
    return typeof printed.data === 'string'
      ? Buffer.from(printed.data, BASE64)
      : fail(ResumePdfError.NoPdfData);
  },
  stop: tab.stop,
});

const main = async (): Promise<ExitCode> => {
  const outcome = await makeResumePdf(
    {
      root: process.cwd(),
      chromePath: chromePathOf(process.env),
      siteUrl: SITE_URL,
      timeLimitMs: STEP_TIME_LIMIT_MS,
    },
    {
      startServer: startFolderServer,
      startChrome: async (chromePath, userDataFolder, signal) =>
        pageOf(await startChrome(chromePath, userDataFolder, signal)),
    },
  );
  if ('problem' in outcome) {
    console.error(outcome.problem);
    return ExitCode.Failure;
  }
  console.log(pdfWritten(outcome));
  return ExitCode.Success;
};

if (import.meta.main) process.exit(await main());
