import { type ChildProcess, spawn } from 'node:child_process';
import { randomInt } from 'node:crypto';
import type { EventEmitter } from 'node:events';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { createServer, type ServerResponse } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { createInterface } from 'node:readline';
import type { Readable } from 'node:stream';
import { setTimeout as delay } from 'node:timers/promises';
import { formatCount } from '../src/format.ts';
import { SITE_URL } from '../src/site.ts';
import { HOME_PAGE, OUT_FOLDER } from './check-script-budget.ts';
import { ExitCode } from './exit-code.ts';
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

export const STEP_TIME_LIMIT_MS = 60_000;
export const DEFAULT_CHROME_PATH =
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
export const TEMPORARY_SUFFIX = '.tmp';

const CHROME_PATH_VARIABLE = 'CHROME_PATH';
const USER_DATA_PREFIX = 'jl-resume-chrome-';
const LOCAL_HOST = '127.0.0.1';
const ANY_FREE_PORT = 0;
const REQUEST_BASE = `http://${LOCAL_HOST}`;
const HTML_EXTENSION = '.html';
const MAX_MESSAGE_ID = 2 ** 31 - 1;
const DEVTOOLS_LINE = /^DevTools listening on (ws:\/\/\S+)$/;
const BLANK_PAGE = 'about:blank';
const NOT_FOUND_STATUS = 404;
const OK_STATUS = 200;
const BINARY_TYPE = 'application/octet-stream';
const BASE64 = 'base64';
const KILL_SIGNAL = 'SIGKILL';

export const Step = {
  Server: 'step 2, serve out/',
  Chrome: 'step 3, start Chrome',
  Page: 'step 4, open the page',
  Links: 'step 5, check the links',
  Print: 'step 6, print the PDF',
  Write: 'step 7, write the files',
} as const;
export type Step = (typeof Step)[keyof typeof Step];

export const ResumePdfError = {
  NoPort: 'the server has no port',
  NoDevTools: 'Chrome stopped before it gave its DevTools address',
  SocketClosed: 'the DevTools connection closed',
  NoTarget: 'Chrome gave no target for the page',
  NoSession: 'Chrome gave no session for the page',
  NoMessage: 'Chrome gave no message',
  NotAList: 'the page did not return a list of addresses',
  NoPdfData: 'Chrome returned no PDF data',
} as const;
export type ResumePdfError =
  (typeof ResumePdfError)[keyof typeof ResumePdfError];

const ContentType = {
  [HTML_EXTENSION]: 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
} as const;

export const DevTools = {
  CreateTarget: 'Target.createTarget',
  AttachToTarget: 'Target.attachToTarget',
  EnablePage: 'Page.enable',
  EmulateMedia: 'Emulation.setEmulatedMedia',
  Navigate: 'Page.navigate',
  LoadEventFired: 'Page.loadEventFired',
  Evaluate: 'Runtime.evaluate',
  PrintToPdf: 'Page.printToPDF',
} as const;
export type DevTools = (typeof DevTools)[keyof typeof DevTools];

const PRINT_MEDIA = 'print';
const REDUCED_MOTION = { name: 'prefers-reduced-motion', value: 'reduce' };
const FONTS_READY = 'document.fonts.ready.then(() => true)';

export const PRINT_OPTIONS = {
  preferCSSPageSize: true,
  printBackground: false,
  displayHeaderFooter: false,
  generateTaggedPDF: true,
  generateDocumentOutline: true,
} as const;

export const missingPage = (path: string): string =>
  `${path} is missing: run npm run build first.`;

export const missingChrome = (path: string): string =>
  `Chrome is not at ${path}: set ${CHROME_PATH_VARIABLE} to the path of Chrome.`;

export const timedOut = (limitMs: number): string =>
  `took more than ${formatCount(limitMs)}ms`;

export const stepStopped = (step: Step, message: string): string =>
  `${step}: ${message}`;

export const localLinksFound = (links: ReadonlyArray<string>): string =>
  stepStopped(
    Step.Links,
    `the PDF would link to the local server: ${links.join(', ')}`,
  );

export const stampNotRenamed = (message: string): string =>
  `${RESUME_PDF} is new and ${RESUME_STAMP} is not, so the two disagree: run the script again. ${message}`;

export const pdfWritten = (written: WrittenPdf): string =>
  `Wrote ${written.pdf}, ${formatCount(written.bytes)} bytes, and ${written.stamp}`;

export const devToolsFailed = (method: DevTools, message: string): string =>
  `${method} failed: ${message}`;

export interface Stoppable {
  readonly stop: () => Promise<void>;
}

export interface PageServer extends Stoppable {
  readonly origin: string;
}

export interface ChromePage extends Stoppable {
  readonly open: (url: string) => Promise<void>;
  readonly linkAddresses: (siteUrl: string) => Promise<ReadonlyArray<string>>;
  readonly print: () => Promise<Uint8Array>;
}

export interface RunParts {
  readonly startServer: (
    folder: string,
    signal: AbortSignal,
  ) => Promise<PageServer>;
  readonly startChrome: (
    chromePath: string,
    userDataFolder: string,
    signal: AbortSignal,
  ) => Promise<ChromePage>;
}

export interface RunOptions {
  readonly root: string;
  readonly chromePath: string;
  readonly siteUrl: string;
  readonly timeLimitMs: number;
}

export interface WrittenPdf {
  readonly pdf: string;
  readonly stamp: string;
  readonly bytes: number;
}

export interface RunProblem {
  readonly problem: string;
}

const fail = (message: string): never => {
  throw new Error(message);
};

const stopAt = (step: Step, message: string): never =>
  fail(stepStopped(step, message));

export const within = async <Result>(
  step: Step,
  limitMs: number,
  work: Promise<Result>,
): Promise<Result> => {
  const timer = new AbortController();
  try {
    return await Promise.race([
      work.catch((error: unknown) => stopAt(step, messageOf(error))),
      delay(limitMs, undefined, { signal: timer.signal }).then(() =>
        stopAt(step, timedOut(limitMs)),
      ),
    ]);
  } finally {
    timer.abort();
  }
};

const withResource = async <Resource extends Stoppable, Result>(
  step: Step,
  limitMs: number,
  start: (signal: AbortSignal) => Promise<Resource>,
  use: (resource: Resource) => Promise<Result>,
): Promise<Result> => {
  const cancel = new AbortController();
  const starting = start(cancel.signal);
  const resource = await within(step, limitMs, starting).catch(
    (error: unknown) => {
      cancel.abort();
      starting.then(
        (late) => late.stop().catch(() => undefined),
        () => undefined,
      );
      throw error;
    },
  );
  try {
    return await use(resource);
  } finally {
    await resource.stop();
  }
};

export const localLinks = (
  addresses: ReadonlyArray<string>,
  localOrigin: string,
): ReadonlyArray<string> =>
  addresses.filter(
    (address) =>
      URL.canParse(address) && new URL(address).origin === localOrigin,
  );

const renameStamp = (temporary: string, path: string): void => {
  try {
    renameSync(temporary, path);
  } catch (error) {
    fail(stampNotRenamed(messageOf(error)));
  }
};

const writeFiles = (
  root: string,
  pdf: Uint8Array,
  text: string,
): WrittenPdf => {
  const pdfPath = join(root, RESUME_PDF);
  const stampPath = join(root, RESUME_STAMP);
  const pdfTemporary = `${pdfPath}${TEMPORARY_SUFFIX}`;
  const stampTemporary = `${stampPath}${TEMPORARY_SUFFIX}`;
  try {
    [pdfPath, stampPath].forEach((path) =>
      mkdirSync(dirname(path), { recursive: true }),
    );
    writeFileSync(pdfTemporary, pdf);
    writeFileSync(stampTemporary, stampJson({ text, pdf: sha256(pdf) }));
    renameSync(pdfTemporary, pdfPath);
    renameStamp(stampTemporary, stampPath);
    return { pdf: RESUME_PDF, stamp: RESUME_STAMP, bytes: pdf.byteLength };
  } catch (error) {
    return stopAt(Step.Write, messageOf(error));
  } finally {
    [pdfTemporary, stampTemporary].forEach((path) =>
      rmSync(path, { force: true, recursive: true }),
    );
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
  const { root, chromePath, timeLimitMs } = options;
  const page = join(root, RESUME_HTML);
  if (!existsSync(page)) return { problem: missingPage(RESUME_HTML) };
  if (!existsSync(chromePath)) return { problem: missingChrome(chromePath) };
  const userDataFolder = mkdtempSync(join(tmpdir(), USER_DATA_PREFIX));
  try {
    return await withResource(
      Step.Server,
      timeLimitMs,
      (signal) => parts.startServer(join(root, OUT_FOLDER), signal),
      (server) =>
        withResource(
          Step.Chrome,
          timeLimitMs,
          (signal) => parts.startChrome(chromePath, userDataFolder, signal),
          (chrome) =>
            printAndWrite(options, server, chrome, readFileSync(page, 'utf8')),
        ),
    );
  } catch (error) {
    return { problem: messageOf(error) };
  } finally {
    rmSync(userDataFolder, { recursive: true, force: true });
  }
};

const decodedPath = (url: string): string | undefined => {
  try {
    return decodeURIComponent(new URL(url, REQUEST_BASE).pathname);
  } catch {
    return undefined;
  }
};

export const fileOfRequest = (
  folder: string,
  url: string,
): string | undefined => {
  const pathname = decodedPath(url);
  if (pathname === undefined) return undefined;
  const withIndex = pathname.endsWith('/')
    ? `${pathname}${HOME_PAGE}`
    : pathname;
  const withExtension =
    extname(withIndex) === '' ? `${withIndex}${HTML_EXTENSION}` : withIndex;
  const root = resolve(folder);
  const file = resolve(root, `.${withExtension}`);
  return file.startsWith(`${root}${sep}`) ? file : undefined;
};

export const contentTypeOf = (file: string): string =>
  Object.entries(ContentType).find(
    ([extension]) => extension === extname(file),
  )?.[1] ?? BINARY_TYPE;

const isFile = (file: string | undefined): file is string =>
  file !== undefined && existsSync(file) && statSync(file).isFile();

const serveFile = (
  folder: string,
  url: string,
  response: ServerResponse,
): void => {
  const file = fileOfRequest(folder, url);
  if (!isFile(file)) {
    response.writeHead(NOT_FOUND_STATUS).end();
    return;
  }
  response
    .writeHead(OK_STATUS, { 'content-type': contentTypeOf(file) })
    .end(readFileSync(file));
};

export const startFolderServer = (
  folder: string,
  _signal: AbortSignal,
): Promise<PageServer> =>
  new Promise((resolveServer, rejectServer) => {
    const server = createServer((request, response) =>
      serveFile(folder, request.url ?? '/', response),
    );
    server.once('error', rejectServer);
    server.listen(ANY_FREE_PORT, LOCAL_HOST, () => {
      const address = server.address();
      if (address === null || typeof address === 'string') {
        rejectServer(new Error(ResumePdfError.NoPort));
        return;
      }
      resolveServer({
        origin: `${REQUEST_BASE}:${address.port}`,
        stop: () =>
          new Promise((closed) => {
            server.closeAllConnections();
            server.close(() => closed());
          }),
      });
    });
  });

type Message = Readonly<Record<string, unknown>>;

const isMessage = (value: unknown): value is Message =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const textOf = (value: unknown): string =>
  typeof value === 'string' ? value : ResumePdfError.NoMessage;

const parseMessage = (event: Event): Message | undefined => {
  if (!(event instanceof MessageEvent) || typeof event.data !== 'string')
    return undefined;
  try {
    const parsed: unknown = JSON.parse(event.data);
    return isMessage(parsed) ? parsed : undefined;
  } catch {
    return undefined;
  }
};

export interface DevToolsSocket extends EventTarget {
  readonly send: (data: string) => void;
}

export interface DevToolsConnection {
  readonly send: (
    method: DevTools,
    params?: Message,
    sessionId?: string,
  ) => Promise<Message>;
  readonly waitFor: (method: DevTools, sessionId: string) => Promise<void>;
}

const closedError = (): Error => new Error(ResumePdfError.SocketClosed);

export const connectionOf = (socket: DevToolsSocket): DevToolsConnection => ({
  send: (method, params = {}, sessionId) =>
    new Promise((resolveCall, rejectCall) => {
      const id = randomInt(MAX_MESSAGE_ID);
      const onClose = () => rejectCall(closedError());
      const onMessage = (event: Event) => {
        const message = parseMessage(event);
        if (message?.id !== id) return;
        socket.removeEventListener('message', onMessage);
        socket.removeEventListener('close', onClose);
        if (isMessage(message.error))
          rejectCall(
            new Error(devToolsFailed(method, textOf(message.error.message))),
          );
        else resolveCall(isMessage(message.result) ? message.result : {});
      };
      socket.addEventListener('message', onMessage);
      socket.addEventListener('close', onClose);
      socket.send(
        JSON.stringify({
          id,
          method,
          params,
          ...(sessionId === undefined ? {} : { sessionId }),
        }),
      );
    }),
  waitFor: (method, sessionId) =>
    new Promise((resolveEvent, rejectEvent) => {
      const onClose = () => rejectEvent(closedError());
      const onMessage = (event: Event) => {
        const message = parseMessage(event);
        if (message?.method !== method || message.sessionId !== sessionId)
          return;
        socket.removeEventListener('message', onMessage);
        socket.removeEventListener('close', onClose);
        resolveEvent();
      };
      socket.addEventListener('message', onMessage);
      socket.addEventListener('close', onClose);
    }),
});

const hasEnded = (chrome: ChildProcess): boolean =>
  chrome.pid === undefined ||
  chrome.exitCode !== null ||
  chrome.signalCode !== null;

const stopProcess = (chrome: ChildProcess): Promise<void> =>
  hasEnded(chrome)
    ? Promise.resolve()
    : new Promise((ended) => {
        chrome.once('exit', () => ended());
        chrome.kill(KILL_SIGNAL);
      });

export interface ChromeProcess extends EventEmitter {
  readonly stderr: Readable | null;
}

export const devToolsAddress = (chrome: ChromeProcess): Promise<string> =>
  new Promise((resolveAddress, rejectAddress) => {
    const { stderr } = chrome;
    if (stderr === null) {
      rejectAddress(new Error(ResumePdfError.NoDevTools));
      return;
    }
    const lines = createInterface({ input: stderr });
    const onExit = () => rejectAddress(new Error(ResumePdfError.NoDevTools));
    const onError = (error: unknown) =>
      rejectAddress(new Error(messageOf(error)));
    chrome.once('exit', onExit);
    chrome.once('error', onError);
    lines.on('line', (line) => {
      const address = DEVTOOLS_LINE.exec(line)?.[1];
      if (address === undefined) return;
      chrome.off('exit', onExit);
      chrome.off('error', onError);
      lines.close();
      stderr.resume();
      resolveAddress(address);
    });
  });

const openSocket = (address: string): Promise<WebSocket> =>
  new Promise((opened, failed) => {
    const socket = new WebSocket(address);
    socket.addEventListener('open', () => opened(socket), { once: true });
    socket.addEventListener('error', () => failed(closedError()), {
      once: true,
    });
  });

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

export const pageOf = (
  browser: DevToolsConnection,
  sessionId: string,
  stop: () => Promise<void>,
): ChromePage => {
  const send = (method: DevTools, params: Message = {}) =>
    browser.send(method, params, sessionId);
  const evaluate = async (expression: string): Promise<unknown> => {
    const evaluated = await send(DevTools.Evaluate, {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (isMessage(evaluated.exceptionDetails))
      fail(
        devToolsFailed(
          DevTools.Evaluate,
          textOf(evaluated.exceptionDetails.text),
        ),
      );
    return isMessage(evaluated.result) ? evaluated.result.value : undefined;
  };
  return {
    open: async (url) => {
      await send(DevTools.EnablePage);
      await send(DevTools.EmulateMedia, {
        media: PRINT_MEDIA,
        features: [REDUCED_MOTION],
      });
      const loaded = browser.waitFor(DevTools.LoadEventFired, sessionId);
      const navigation = await send(DevTools.Navigate, { url });
      if (typeof navigation.errorText === 'string')
        fail(devToolsFailed(DevTools.Navigate, navigation.errorText));
      await loaded;
      await evaluate(FONTS_READY);
    },
    linkAddresses: async (siteUrl) => {
      const addresses = await evaluate(
        `(${rewriteAndReadLinks.toString()})(${JSON.stringify(siteUrl)})`,
      );
      return isAddressList(addresses)
        ? addresses
        : fail(ResumePdfError.NotAList);
    },
    print: async () => {
      const printed = await send(DevTools.PrintToPdf, PRINT_OPTIONS);
      return typeof printed.data === 'string'
        ? Buffer.from(printed.data, BASE64)
        : fail(ResumePdfError.NoPdfData);
    },
    stop,
  };
};

const attachedPage = async (
  browser: DevToolsConnection,
  stop: () => Promise<void>,
): Promise<ChromePage> => {
  const target = await browser.send(DevTools.CreateTarget, {
    url: BLANK_PAGE,
  });
  if (typeof target.targetId !== 'string') fail(ResumePdfError.NoTarget);
  const attached = await browser.send(DevTools.AttachToTarget, {
    targetId: target.targetId,
    flatten: true,
  });
  return typeof attached.sessionId === 'string'
    ? pageOf(browser, attached.sessionId, stop)
    : fail(ResumePdfError.NoSession);
};

export const startChrome = async (
  chromePath: string,
  userDataFolder: string,
  signal: AbortSignal,
): Promise<ChromePage> => {
  const chrome = spawn(
    chromePath,
    [
      '--headless',
      `--user-data-dir=${userDataFolder}`,
      `--remote-debugging-port=${ANY_FREE_PORT}`,
      '--no-first-run',
      '--no-default-browser-check',
      BLANK_PAGE,
    ],
    { stdio: ['ignore', 'ignore', 'pipe'] },
  );
  signal.addEventListener('abort', () => chrome.kill(KILL_SIGNAL), {
    once: true,
  });
  const socket = await openSocket(await devToolsAddress(chrome)).catch(
    async (error: unknown) => {
      await stopProcess(chrome);
      throw error;
    },
  );
  const stop = async () => {
    socket.close();
    await stopProcess(chrome);
  };
  return attachedPage(connectionOf(socket), stop).catch(
    async (error: unknown) => {
      await stop();
      throw error;
    },
  );
};

const main = async (): Promise<ExitCode> => {
  const outcome = await makeResumePdf(
    {
      root: process.cwd(),
      chromePath: process.env[CHROME_PATH_VARIABLE] ?? DEFAULT_CHROME_PATH,
      siteUrl: SITE_URL,
      timeLimitMs: STEP_TIME_LIMIT_MS,
    },
    { startServer: startFolderServer, startChrome },
  );
  if ('problem' in outcome) {
    console.error(outcome.problem);
    return ExitCode.Failure;
  }
  console.log(pdfWritten(outcome));
  return ExitCode.Success;
};

if (import.meta.main) process.exit(await main());
