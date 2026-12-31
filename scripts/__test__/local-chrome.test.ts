import { EventEmitter } from 'node:events';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { PassThrough } from 'node:stream';
import { describe, expect, it, vi } from 'vitest';
import {
  type ChromeParts,
  type ChromeProcess,
  ChromeError,
  ChromeStep,
  chromePathOf,
  connectionOf,
  contentTypeOf,
  DEFAULT_CHROME_PATH,
  DevTools,
  devToolsAddress,
  devToolsFailed,
  type DevToolsSocket,
  fileOfRequest,
  Media,
  missingChrome,
  openPage,
  type PageServer,
  startFolderServer,
  stepStopped,
  type Stoppable,
  timedOut,
  withServerAndChrome,
  within,
  writeInOrder,
} from '../local-chrome.ts';
import {
  LOCAL_ORIGIN,
  methodsOf,
  never,
  SESSION_ID,
  SHORT_LIMIT_MS,
  tabAnswering,
  temporaryFilesIn,
} from './helpers/chrome.ts';
import { folderWith, temporaryFolder } from './helpers/files.ts';

const FOLDER_PREFIX = 'jl-local-chrome-';
const PAGE_HTML = '<html><body><main>a page</main></body></html>';
const PDF_TEXT = '%PDF-1.7';
const STEP = 'step 4, open the page';

interface Fakes {
  readonly parts: ChromeParts<Stoppable>;
  readonly serverStop: ReturnType<typeof vi.fn>;
  readonly chromeStop: ReturnType<typeof vi.fn>;
  readonly userDataFolders: () => ReadonlyArray<string>;
}

const fakes = (): Fakes => {
  const serverStop = vi.fn(() => Promise.resolve());
  const chromeStop = vi.fn(() => Promise.resolve());
  const startChrome = vi.fn(
    (
      _chromePath: string,
      _userDataFolder: string,
      _signal: AbortSignal,
    ): Promise<Stoppable> => Promise.resolve({ stop: chromeStop }),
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

const runIn = (root: string, chromePath = process.execPath) => ({
  root,
  chromePath,
  timeLimitMs: SHORT_LIMIT_MS,
});

describe('a step and its time limit', () => {
  it('gives the result of work that ends in time', async () => {
    expect(await within(STEP, SHORT_LIMIT_MS, Promise.resolve(1))).toBe(1);
  });

  it('stops with the name of the step when the work goes past the limit', async () => {
    await expect(within(STEP, SHORT_LIMIT_MS, never())).rejects.toThrow(
      stepStopped(STEP, timedOut(SHORT_LIMIT_MS)),
    );
  });

  it('stops with the name of the step and the error of work that fails', async () => {
    await expect(
      within(STEP, SHORT_LIMIT_MS, Promise.reject(new Error('broken'))),
    ).rejects.toThrow(stepStopped(STEP, 'broken'));
  });
});

describe('the server and Chrome of a run', () => {
  it('gives both to the work, then stops both and removes the folder of Chrome', async () => {
    const run = fakes();
    const seen = vi.fn((server: PageServer, _page: Stoppable) =>
      Promise.resolve(server.origin),
    );
    expect(
      await withServerAndChrome(
        runIn(temporaryFolder(FOLDER_PREFIX)),
        run.parts,
        seen,
      ),
    ).toBe(LOCAL_ORIGIN);
    expect(seen).toHaveBeenCalledOnce();
    expect(run.serverStop).toHaveBeenCalledOnce();
    expect(run.chromeStop).toHaveBeenCalledOnce();
    expect(run.userDataFolders().filter((path) => existsSync(path))).toEqual(
      [],
    );
  });

  it('starts nothing when Chrome is not at its path', async () => {
    const root = temporaryFolder(FOLDER_PREFIX);
    const chromePath = join(root, 'no-chrome');
    const run = fakes();
    expect(
      await withServerAndChrome(runIn(root, chromePath), run.parts, () =>
        Promise.resolve(1),
      ),
    ).toEqual({ problem: missingChrome(chromePath) });
    expect(run.userDataFolders()).toEqual([]);
  });

  it('gives the error of the work as the problem, and stops both', async () => {
    const run = fakes();
    expect(
      await withServerAndChrome(
        runIn(temporaryFolder(FOLDER_PREFIX)),
        run.parts,
        () => Promise.reject(new Error('the work failed')),
      ),
    ).toEqual({ problem: 'the work failed' });
    expect(run.serverStop).toHaveBeenCalledOnce();
    expect(run.chromeStop).toHaveBeenCalledOnce();
  });

  it('stops with step 2 when the server does not start in time, and starts no Chrome', async () => {
    const run = fakes();
    expect(
      await withServerAndChrome(
        runIn(temporaryFolder(FOLDER_PREFIX)),
        { ...run.parts, startServer: never },
        () => Promise.resolve(1),
      ),
    ).toEqual({
      problem: stepStopped(ChromeStep.Server, timedOut(SHORT_LIMIT_MS)),
    });
    expect(run.userDataFolders()).toEqual([]);
  });

  it('takes the path of Chrome from CHROME_PATH, or the path of a Mac', () => {
    expect(chromePathOf({ CHROME_PATH: '/opt/chrome' })).toBe('/opt/chrome');
    expect(chromePathOf({})).toBe(DEFAULT_CHROME_PATH);
    expect(missingChrome('/x')).toContain('CHROME_PATH');
  });
});

describe('the files, written through .tmp and renamed in order', () => {
  it('writes each file, makes its folder, and leaves no .tmp file', () => {
    const root = temporaryFolder(FOLDER_PREFIX);
    writeInOrder(
      root,
      [
        { path: join('a', 'one.txt'), content: 'one' },
        { path: 'two.bin', content: new Uint8Array([2]) },
      ],
      () => 'unused',
    );
    expect(readFileSync(join(root, 'a', 'one.txt'), 'utf8')).toBe('one');
    expect([...readFileSync(join(root, 'two.bin'))]).toEqual([2]);
    expect(temporaryFilesIn(root)).toEqual([]);
  });

  it('stops at the rename that fails, names it and each file after it, and removes each .tmp file', () => {
    const root = folderWith(FOLDER_PREFIX, {
      'one.txt': 'old one',
      'three.txt': 'old three',
    });
    mkdirSync(join(root, 'two.txt'));
    writeFileSync(join(root, 'two.txt', 'blocker'), '');
    expect(() =>
      writeInOrder(
        root,
        [
          { path: 'one.txt', content: 'new one' },
          { path: 'two.txt', content: 'new two' },
          { path: 'three.txt', content: 'new three' },
        ],
        (left) => `not renamed: ${left.join(', ')}`,
      ),
    ).toThrow('not renamed: two.txt, three.txt');
    expect(readFileSync(join(root, 'one.txt'), 'utf8')).toBe('new one');
    expect(readFileSync(join(root, 'three.txt'), 'utf8')).toBe('old three');
    expect(temporaryFilesIn(root)).toEqual([]);
  });

  it('renames nothing when a .tmp file cannot be written', () => {
    const root = folderWith(FOLDER_PREFIX, { 'one.txt': 'old one' });
    mkdirSync(join(root, 'two.txt.tmp'));
    writeFileSync(join(root, 'two.txt.tmp', 'blocker'), '');
    expect(() =>
      writeInOrder(
        root,
        [
          { path: 'one.txt', content: 'new one' },
          { path: 'two.txt', content: 'new two' },
        ],
        () => 'unused',
      ),
    ).toThrow();
    expect(readFileSync(join(root, 'one.txt'), 'utf8')).toBe('old one');
    expect(temporaryFilesIn(root)).toEqual([]);
  });
});

describe('a page opened in Chrome', () => {
  it('emulates the media, reduced motion and the light theme (index-pages I-02), waits for the load, then for the fonts', async () => {
    const tab = tabAnswering({});
    await openPage(tab, 'http://x/', Media.Screen);
    expect(methodsOf(tab)).toEqual([
      DevTools.EnablePage,
      DevTools.EmulateMedia,
      DevTools.Navigate,
      DevTools.Evaluate,
    ]);
    expect(tab.calls()[1]).toEqual([
      DevTools.EmulateMedia,
      {
        media: 'screen',
        features: [
          { name: 'prefers-reduced-motion', value: 'reduce' },
          { name: 'prefers-color-scheme', value: 'light' },
        ],
      },
      SESSION_ID,
    ]);
  });

  it('stops with the error of a failed navigation, and of a script error in the page', async () => {
    await expect(
      openPage(
        tabAnswering({ [DevTools.Navigate]: { errorText: 'net::ERR' } }),
        'http://x/',
        Media.Print,
      ),
    ).rejects.toThrow(devToolsFailed(DevTools.Navigate, 'net::ERR'));
    await expect(
      tabAnswering({
        [DevTools.Evaluate]: { exceptionDetails: { text: 'Uncaught' } },
      }).evaluate('1'),
    ).rejects.toThrow(devToolsFailed(DevTools.Evaluate, 'Uncaught'));
  });

  it('gives the value the page returns', async () => {
    expect(
      await tabAnswering({
        [DevTools.Evaluate]: { result: { value: 7 } },
      }).evaluate('7'),
    ).toBe(7);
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
      'jeff-lagarde-resume.pdf': PDF_TEXT,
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
      [
        'a.html',
        'a.css',
        'a.js',
        'a.woff2',
        'a.webp',
        'a.png',
        'a.txt',
        'a.bin',
      ].map(contentTypeOf),
    ).toEqual([
      'text/html; charset=utf-8',
      'text/css; charset=utf-8',
      'text/javascript; charset=utf-8',
      'font/woff2',
      'image/webp',
      'image/png',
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
    await expect(answer).rejects.toThrow(ChromeError.SocketClosed);
    await expect(loaded).rejects.toThrow(ChromeError.SocketClosed);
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
    await expect(address).rejects.toThrow(ChromeError.NoDevTools);
  });

  it('stops with the error of a Chrome that cannot start', async () => {
    const chrome = fakeChrome();
    const address = devToolsAddress(chrome);
    chrome.emit('error', new Error('spawn EACCES'));
    await expect(address).rejects.toThrow('spawn EACCES');
  });
});
