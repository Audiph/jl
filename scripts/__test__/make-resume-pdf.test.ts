import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { EventEmitter } from 'node:events';
import { join } from 'node:path';
import { PassThrough } from 'node:stream';
import { describe, expect, it, vi } from 'vitest';
import { CONTACT_MAILTO, SITE_URL } from '../../src/site.ts';
import {
  type ChromePage,
  type ChromeProcess,
  connectionOf,
  contentTypeOf,
  DevTools,
  devToolsAddress,
  devToolsFailed,
  type DevToolsConnection,
  type DevToolsSocket,
  fileOfRequest,
  pageOf,
  PRINT_OPTIONS,
  ResumePdfError,
  stampNotRenamed,
  startFolderServer,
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
          Promise.resolve([`${siteUrl}${STUDY_PATH}`, CONTACT_MAILTO]),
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

  it('names the PDF as new and the stamp as old when the second rename fails, and tells to run it again', async () => {
    const root = rootWithEarlierFiles();
    rmSync(join(root, RESUME_STAMP));
    mkdirSync(join(root, RESUME_STAMP));
    writeFileSync(join(root, RESUME_STAMP, 'blocker'), '');
    const fakes = fakesWith();
    const outcome = await makeResumePdf(optionsFor(root), fakes.parts);
    expect(
      'problem' in outcome &&
        outcome.problem.startsWith(`${Step.Write}: ${stampNotRenamed('')}`),
    ).toBe(true);
    expect(stampNotRenamed('')).toContain('run the script again');
    expect(new Uint8Array(readFileSync(join(root, RESUME_PDF)))).toEqual(
      PDF_BYTES,
    );
    expect(temporaryFilesIn(root)).toEqual([]);
    expectAllStopped(fakes);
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
      localLinks([`${SITE_URL}${STUDY_PATH}`, CONTACT_MAILTO], LOCAL_ORIGIN),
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

  it('gives no file for an address outside the folder, or one with a broken escape', () => {
    expect(fileOfRequest(folder, '/..%2Fsecret')).toBeUndefined();
    expect(fileOfRequest(folder, '/%E0')).toBeUndefined();
  });
});

describe('the local server (step 2)', () => {
  it('sends a page by its address with no extension, a file with its type, and 404 for a file it does not hold', async () => {
    const folder = folderWith(FOLDER_PREFIX, {
      'resume.html': PAGE_HTML,
      'index.html': '<p>home</p>',
      'jeff-lagarde-resume.pdf': EARLIER_PDF,
    });
    const server = await startFolderServer(
      folder,
      new AbortController().signal,
    );
    try {
      const resume = await fetch(`${server.origin}/resume`);
      expect([resume.status, resume.headers.get('content-type')]).toEqual([
        200,
        'text/html; charset=utf-8',
      ]);
      expect(await resume.text()).toBe(PAGE_HTML);
      expect(await (await fetch(`${server.origin}/`)).text()).toBe(
        '<p>home</p>',
      );
      const pdf = await fetch(`${server.origin}/jeff-lagarde-resume.pdf`);
      expect(pdf.headers.get('content-type')).toBe('application/octet-stream');
      expect((await fetch(`${server.origin}/missing`)).status).toBe(404);
      expect((await fetch(`${server.origin}/..%2Fsecret`)).status).toBe(404);
      expect((await fetch(`${server.origin}/%E0`)).status).toBe(404);
    } finally {
      await server.stop();
    }
    expect(server.origin).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/);
  });

  it('gives each file of the export its content type', () => {
    expect(
      ['a.html', 'a.css', 'a.js', 'a.woff2', 'a.webp', 'a.txt', 'a.bin'].map(
        contentTypeOf,
      ),
    ).toEqual([
      'text/html; charset=utf-8',
      'text/css; charset=utf-8',
      'text/javascript; charset=utf-8',
      'font/woff2',
      'image/webp',
      'text/plain; charset=utf-8',
      'application/octet-stream',
    ]);
  });
});

interface SentMessage {
  readonly id: number;
  readonly method: string;
  readonly params: Readonly<Record<string, unknown>>;
  readonly sessionId?: string;
}

interface FakeSocket {
  readonly socket: DevToolsSocket;
  readonly sent: () => ReadonlyArray<SentMessage>;
  readonly reply: (message: Readonly<Record<string, unknown>>) => void;
}

const fakeSocket = (): FakeSocket => {
  const send = vi.fn((_data: string) => undefined);
  const target = new EventTarget();
  return {
    socket: Object.assign(target, { send }),
    sent: () =>
      send.mock.calls.map(([data]) => JSON.parse(data) as SentMessage),
    reply: (message) =>
      target.dispatchEvent(
        new MessageEvent('message', { data: JSON.stringify(message) }),
      ),
  };
};

const lastId = (fake: FakeSocket): number => fake.sent().at(-1)?.id ?? 0;

describe('the DevTools connection (steps 3 to 6)', () => {
  it('sends the method with its session, and resolves with the result of the answer with its id', async () => {
    const fake = fakeSocket();
    const answer = connectionOf(fake.socket).send(
      DevTools.Navigate,
      { url: 'http://127.0.0.1:4000/resume' },
      'session-1',
    );
    expect(fake.sent()).toEqual([
      {
        id: expect.any(Number),
        method: 'Page.navigate',
        params: { url: 'http://127.0.0.1:4000/resume' },
        sessionId: 'session-1',
      },
    ]);
    fake.reply({ id: lastId(fake) + 1, result: { other: true } });
    fake.socket.dispatchEvent(
      new MessageEvent('message', { data: 'not json' }),
    );
    fake.reply({ id: lastId(fake), result: { frameId: 'frame' } });
    expect(await answer).toEqual({ frameId: 'frame' });
  });

  it('rejects with the method and the message of an error answer', async () => {
    const fake = fakeSocket();
    const answer = connectionOf(fake.socket).send(DevTools.PrintToPdf);
    fake.reply({ id: lastId(fake), error: { message: 'Printing failed' } });
    await expect(answer).rejects.toThrow(
      devToolsFailed(DevTools.PrintToPdf, 'Printing failed'),
    );
  });

  it('rejects a call and a wait when the connection closes', async () => {
    const fake = fakeSocket();
    const connection = connectionOf(fake.socket);
    const answer = connection.send(DevTools.EnablePage);
    const loaded = connection.waitFor(DevTools.LoadEventFired, 'session-1');
    fake.socket.dispatchEvent(new Event('close'));
    await expect(answer).rejects.toThrow(ResumePdfError.SocketClosed);
    await expect(loaded).rejects.toThrow(ResumePdfError.SocketClosed);
  });

  it('waits for the event of its own session', async () => {
    const fake = fakeSocket();
    const loaded = vi.fn();
    connectionOf(fake.socket)
      .waitFor(DevTools.LoadEventFired, 'session-1')
      .then(loaded);
    fake.reply({ method: 'Page.loadEventFired', sessionId: 'session-2' });
    await Promise.resolve();
    expect(loaded).not.toHaveBeenCalled();
    fake.reply({ method: 'Page.loadEventFired', sessionId: 'session-1' });
    await vi.waitFor(() => expect(loaded).toHaveBeenCalledOnce());
  });
});

interface AnsweringConnection extends DevToolsConnection {
  readonly calls: () => ReadonlyArray<unknown>;
}

const connectionAnswering = (
  answers: Readonly<Record<string, Readonly<Record<string, unknown>>>>,
): AnsweringConnection => {
  const send = vi.fn((method: DevTools, _params?: unknown) =>
    Promise.resolve(answers[method] ?? {}),
  );
  return {
    send,
    waitFor: () => Promise.resolve(),
    calls: () => send.mock.calls,
  };
};

describe('the page in Chrome (steps 4 to 6)', () => {
  it('prints with the options of the spec, and gives the bytes of the PDF', async () => {
    const connection = connectionAnswering({
      [DevTools.PrintToPdf]: { data: Buffer.from('%PDF').toString('base64') },
    });
    const page = pageOf(connection, 'session-1', () => Promise.resolve());
    expect(new TextDecoder().decode(await page.print())).toBe('%PDF');
    expect(connection.calls()).toEqual([
      [DevTools.PrintToPdf, PRINT_OPTIONS, 'session-1'],
    ]);
    expect(PRINT_OPTIONS).toEqual({
      preferCSSPageSize: true,
      printBackground: false,
      displayHeaderFooter: false,
      generateTaggedPDF: true,
      generateDocumentOutline: true,
    });
  });

  it('stops with a named error when Chrome returns no PDF data', async () => {
    const page = pageOf(connectionAnswering({}), 's', () => Promise.resolve());
    await expect(page.print()).rejects.toThrow(ResumePdfError.NoPdfData);
  });

  it('emulates print and reduced motion before it opens the page', async () => {
    const connection = connectionAnswering({});
    await pageOf(connection, 's', () => Promise.resolve()).open('http://x/');
    expect(
      connection.calls().map((call) => (call as ReadonlyArray<unknown>)[0]),
    ).toEqual([
      DevTools.EnablePage,
      DevTools.EmulateMedia,
      DevTools.Navigate,
      DevTools.Evaluate,
    ]);
    expect((connection.calls()[1] as ReadonlyArray<unknown>)[1]).toEqual({
      media: 'print',
      features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
    });
  });

  it('stops with the error of a failed navigation, and of a script error in the page', async () => {
    const failedNavigation = pageOf(
      connectionAnswering({ [DevTools.Navigate]: { errorText: 'net::ERR' } }),
      's',
      () => Promise.resolve(),
    );
    await expect(failedNavigation.open('http://x/')).rejects.toThrow(
      devToolsFailed(DevTools.Navigate, 'net::ERR'),
    );
    const scriptError = pageOf(
      connectionAnswering({
        [DevTools.Evaluate]: { exceptionDetails: { text: 'Uncaught' } },
      }),
      's',
      () => Promise.resolve(),
    );
    await expect(scriptError.linkAddresses(SITE_URL)).rejects.toThrow(
      devToolsFailed(DevTools.Evaluate, 'Uncaught'),
    );
  });

  it('gives the addresses the page returns, and stops when they are not a list of texts', async () => {
    const addresses = pageOf(
      connectionAnswering({
        [DevTools.Evaluate]: { result: { value: [`${SITE_URL}/`] } },
      }),
      's',
      () => Promise.resolve(),
    );
    expect(await addresses.linkAddresses(SITE_URL)).toEqual([`${SITE_URL}/`]);
    const notAList = pageOf(
      connectionAnswering({ [DevTools.Evaluate]: { result: { value: 1 } } }),
      's',
      () => Promise.resolve(),
    );
    await expect(notAList.linkAddresses(SITE_URL)).rejects.toThrow(
      ResumePdfError.NotAList,
    );
  });
});

interface FakeChrome extends ChromeProcess {
  readonly stderr: PassThrough;
}

const fakeChrome = (): FakeChrome =>
  Object.assign(new EventEmitter(), { stderr: new PassThrough() });

describe('the DevTools address of Chrome (step 3)', () => {
  it('reads it from the line Chrome writes, and keeps reading what Chrome writes after it', async () => {
    const chrome = fakeChrome();
    const address = devToolsAddress(chrome);
    chrome.stderr.write('a warning\n');
    chrome.stderr.write(
      'DevTools listening on ws://127.0.0.1:9222/devtools/browser/abc\n',
    );
    expect(await address).toBe('ws://127.0.0.1:9222/devtools/browser/abc');
    expect(chrome.stderr.isPaused()).toBe(false);
    expect(chrome.listenerCount('error')).toBe(0);
  });

  it('stops when Chrome ends before it writes the line', async () => {
    const chrome = fakeChrome();
    const address = devToolsAddress(chrome);
    chrome.emit('exit', 1);
    await expect(address).rejects.toThrow(ResumePdfError.NoDevTools);
  });

  it('stops with the error of a Chrome that cannot start', async () => {
    const chrome = fakeChrome();
    const address = devToolsAddress(chrome);
    chrome.emit('error', new Error('spawn EACCES'));
    await expect(address).rejects.toThrow('spawn EACCES');
  });
});
