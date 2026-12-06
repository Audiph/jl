import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { SITE_URL } from '../../src/site.ts';
import {
  type ChromePage,
  fileOfRequest,
  localLinks,
  localLinksFound,
  makeResumePdf,
  missingChrome,
  missingPage,
  type PageServer,
  type RunOptions,
  type RunParts,
  Step,
  stepStopped,
  TEMPORARY_SUFFIX,
  timedOut,
} from '../make-resume-pdf.ts';
import {
  pageText,
  RESUME_HTML,
  RESUME_PDF,
  RESUME_STAMP,
  type ResumeStamp,
  sha256,
} from '../resume-pdf.ts';
import { filesIn, folderWith, temporaryFolder } from './helpers/files.ts';

const FOLDER_PREFIX = 'jl-resume-pdf-';
const SHORT_LIMIT_MS = 10;
const LOCAL_ORIGIN = 'http://127.0.0.1:4000';
const PAGE_HTML =
  '<html><head><title>Jeff Lagarde</title></head><body><main><h1>Jeff Lagarde</h1></main></body></html>';
const PDF_BYTES = new TextEncoder().encode('%PDF-1.7 a printed résumé');
const EARLIER_PDF = 'the PDF of the run before';
const EARLIER_STAMP = '{ "text": "before", "pdf": "before" }\n';
const PROTOCOL_ERROR = 'Page.printToPDF failed: Printing is not available';
const STUDY_PATH = '/work/ravel';

interface Fakes {
  readonly parts: RunParts;
  readonly serverStop: ReturnType<typeof vi.fn>;
  readonly chromeStop: ReturnType<typeof vi.fn>;
  readonly userDataFolders: () => ReadonlyArray<string>;
}

const never = <Result>(): Promise<Result> => new Promise(() => undefined);

const fakesWith = (chrome: Partial<ChromePage> = {}): Fakes => {
  const serverStop = vi.fn(() => Promise.resolve());
  const chromeStop = vi.fn(() => Promise.resolve());
  const startChrome = vi.fn(
    (
      _chromePath: string,
      _userDataFolder: string,
      _signal: AbortSignal,
    ): Promise<ChromePage> =>
      Promise.resolve({
        open: () => Promise.resolve(),
        linkAddresses: (siteUrl) =>
          Promise.resolve([`${siteUrl}${STUDY_PATH}`, 'mailto:hello@j-l.dev']),
        print: () => Promise.resolve(PDF_BYTES),
        stop: chromeStop,
        ...chrome,
      }),
  );
  const server: PageServer = { origin: LOCAL_ORIGIN, stop: serverStop };
  return {
    parts: { startServer: () => Promise.resolve(server), startChrome },
    serverStop,
    chromeStop,
    userDataFolders: () =>
      startChrome.mock.calls.map(([, userDataFolder]) => userDataFolder),
  };
};

const builtRoot = (): string =>
  folderWith(FOLDER_PREFIX, { [RESUME_HTML]: PAGE_HTML });

const rootWithEarlierFiles = (): string =>
  folderWith(FOLDER_PREFIX, {
    [RESUME_HTML]: PAGE_HTML,
    [RESUME_PDF]: EARLIER_PDF,
    [RESUME_STAMP]: EARLIER_STAMP,
  });

const optionsFor = (
  root: string,
  changes: Partial<RunOptions> = {},
): RunOptions => ({
  root,
  chromePath: process.execPath,
  siteUrl: SITE_URL,
  timeLimitMs: SHORT_LIMIT_MS,
  ...changes,
});

const temporaryFilesIn = (root: string): ReadonlyArray<string> =>
  readdirSync(root, { recursive: true, encoding: 'utf8' }).filter((path) =>
    path.endsWith(TEMPORARY_SUFFIX),
  );

const expectNothingChanged = (root: string): void => {
  expect(readFileSync(join(root, RESUME_PDF), 'utf8')).toBe(EARLIER_PDF);
  expect(readFileSync(join(root, RESUME_STAMP), 'utf8')).toBe(EARLIER_STAMP);
  expect(temporaryFilesIn(root)).toEqual([]);
};

const expectAllStopped = (fakes: Fakes): void => {
  expect(fakes.chromeStop).toHaveBeenCalledOnce();
  expect(fakes.serverStop).toHaveBeenCalledOnce();
  expect(fakes.userDataFolders()).toHaveLength(1);
  expect(fakes.userDataFolders().filter((path) => existsSync(path))).toEqual(
    [],
  );
};

describe('make-resume-pdf: a good run (R-09)', () => {
  it('writes the PDF and its stamp, the text of the page and the SHA-256 of the PDF, and leaves no .tmp file', async () => {
    const root = rootWithEarlierFiles();
    const fakes = fakesWith();
    const outcome = await makeResumePdf(optionsFor(root), fakes.parts);
    expect(outcome).toEqual({
      pdf: RESUME_PDF,
      stamp: RESUME_STAMP,
      bytes: PDF_BYTES.byteLength,
    });
    expect(new Uint8Array(readFileSync(join(root, RESUME_PDF)))).toEqual(
      PDF_BYTES,
    );
    const stamp = JSON.parse(
      readFileSync(join(root, RESUME_STAMP), 'utf8'),
    ) as ResumeStamp;
    expect(stamp).toEqual({
      text: pageText(PAGE_HTML),
      pdf: sha256(PDF_BYTES),
    });
    expect(temporaryFilesIn(root)).toEqual([]);
    expectAllStopped(fakes);
  });

  it('makes the folders of the PDF and the stamp when they do not exist', async () => {
    const root = builtRoot();
    await makeResumePdf(optionsFor(root), fakesWith().parts);
    expect(filesIn(root).map((path) => path.slice(root.length + 1))).toEqual([
      RESUME_HTML,
      RESUME_PDF,
      RESUME_STAMP,
    ]);
  });

  it('opens /resume on the local server', async () => {
    const open = vi.fn(() => Promise.resolve());
    await makeResumePdf(optionsFor(builtRoot()), fakesWith({ open }).parts);
    expect(open).toHaveBeenCalledWith(`${LOCAL_ORIGIN}/resume`);
  });
});

describe('make-resume-pdf: the two checks before it starts (R-14)', () => {
  it('stops with the name of the page when out/resume.html is missing, and starts nothing', async () => {
    const root = temporaryFolder(FOLDER_PREFIX);
    const fakes = fakesWith();
    expect(await makeResumePdf(optionsFor(root), fakes.parts)).toEqual({
      problem: missingPage(RESUME_HTML),
    });
    expect(missingPage(RESUME_HTML)).toContain('out/resume.html');
    expect(fakes.userDataFolders()).toEqual([]);
    expect(filesIn(root)).toEqual([]);
  });

  it('stops with the path and CHROME_PATH when Chrome is not at its path, and starts nothing', async () => {
    const root = rootWithEarlierFiles();
    const chromePath = join(root, 'no-chrome');
    const fakes = fakesWith();
    expect(
      await makeResumePdf(optionsFor(root, { chromePath }), fakes.parts),
    ).toEqual({ problem: missingChrome(chromePath) });
    expect(missingChrome(chromePath)).toContain('CHROME_PATH');
    expect(fakes.userDataFolders()).toEqual([]);
    expectNothingChanged(root);
  });
});

describe('make-resume-pdf: a step that fails (R-14)', () => {
  it('stops with the name of step 4 when it goes past the time limit', async () => {
    const root = rootWithEarlierFiles();
    const fakes = fakesWith({ open: never });
    expect(await makeResumePdf(optionsFor(root), fakes.parts)).toEqual({
      problem: stepStopped(Step.Page, timedOut(SHORT_LIMIT_MS)),
    });
    expectAllStopped(fakes);
    expectNothingChanged(root);
  });

  it('stops with the local link when step 5 finds one (I-03)', async () => {
    const root = rootWithEarlierFiles();
    const local = `${LOCAL_ORIGIN}${STUDY_PATH}`;
    const fakes = fakesWith({
      linkAddresses: () => Promise.resolve([`${SITE_URL}/`, local]),
    });
    expect(await makeResumePdf(optionsFor(root), fakes.parts)).toEqual({
      problem: localLinksFound([local]),
    });
    expect(localLinksFound([local])).toContain(Step.Links);
    expectAllStopped(fakes);
    expectNothingChanged(root);
  });

  it('stops with the step and the error when Chrome returns a protocol error in step 6', async () => {
    const root = rootWithEarlierFiles();
    const fakes = fakesWith({
      print: () => Promise.reject(new Error(PROTOCOL_ERROR)),
    });
    expect(await makeResumePdf(optionsFor(root), fakes.parts)).toEqual({
      problem: stepStopped(Step.Print, PROTOCOL_ERROR),
    });
    expectAllStopped(fakes);
    expectNothingChanged(root);
  });

  it('stops before the first rename when a temporary file cannot be written, and removes the other', async () => {
    const root = rootWithEarlierFiles();
    mkdirSync(join(root, `${RESUME_STAMP}${TEMPORARY_SUFFIX}`));
    writeFileSync(
      join(root, `${RESUME_STAMP}${TEMPORARY_SUFFIX}`, 'blocker'),
      '',
    );
    const fakes = fakesWith();
    const outcome = await makeResumePdf(optionsFor(root), fakes.parts);
    expect('problem' in outcome && outcome.problem).toMatch(
      new RegExp(`^${Step.Write}: `),
    );
    expectAllStopped(fakes);
    expectNothingChanged(root);
  });

  it('stops Chrome when it starts after the time limit', async () => {
    const root = rootWithEarlierFiles();
    const lateStop = vi.fn(() => Promise.resolve());
    const late = Promise.withResolvers<ChromePage>();
    const serverStop = vi.fn(() => Promise.resolve());
    const outcome = await makeResumePdf(optionsFor(root), {
      startServer: () =>
        Promise.resolve({ origin: LOCAL_ORIGIN, stop: serverStop }),
      startChrome: (_chromePath, _userDataFolder, signal) => {
        signal.addEventListener('abort', () =>
          late.resolve({
            open: never,
            linkAddresses: never,
            print: never,
            stop: lateStop,
          }),
        );
        return late.promise;
      },
    });
    expect(outcome).toEqual({
      problem: stepStopped(Step.Chrome, timedOut(SHORT_LIMIT_MS)),
    });
    await late.promise;
    await vi.waitFor(() => expect(lateStop).toHaveBeenCalledOnce());
    expect(serverStop).toHaveBeenCalledOnce();
    expectNothingChanged(root);
  });
});

describe('the links of the PDF (I-03)', () => {
  it('finds a link to the local server', () => {
    expect(
      localLinks(
        [`${LOCAL_ORIGIN}${STUDY_PATH}`, `${SITE_URL}${STUDY_PATH}`],
        LOCAL_ORIGIN,
      ),
    ).toEqual([`${LOCAL_ORIGIN}${STUDY_PATH}`]);
  });

  it('passes a list with only www.j-l.dev and mailto:', () => {
    expect(
      localLinks(
        [`${SITE_URL}${STUDY_PATH}`, 'mailto:hello@j-l.dev'],
        LOCAL_ORIGIN,
      ),
    ).toEqual([]);
  });
});

describe('the file of a request to the local server (step 2)', () => {
  const folder = '/site/out';

  it.each([
    ['/resume', '/site/out/resume.html'],
    ['/', '/site/out/index.html'],
    ['/work/ravel?x=1', '/site/out/work/ravel.html'],
    ['/_next/static/chunks/a.js', '/site/out/_next/static/chunks/a.js'],
    ['/jeff-lagarde-resume.pdf', '/site/out/jeff-lagarde-resume.pdf'],
  ])('gives %s the file %s', (url, file) => {
    expect(fileOfRequest(folder, url)).toBe(file);
  });

  it('gives no file for an address outside the folder', () => {
    expect(fileOfRequest(folder, '/..%2Fsecret')).toBeUndefined();
  });
});
