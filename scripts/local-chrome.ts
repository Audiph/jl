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
import { HOME_PAGE, OUT_FOLDER } from './check-script-budget.ts';
import { messageOf } from './report.ts';

export const STEP_TIME_LIMIT_MS = 60_000;
export const DEFAULT_CHROME_PATH =
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
export const CHROME_PATH_VARIABLE = 'CHROME_PATH';
export const TEMPORARY_SUFFIX = '.tmp';
export const BASE64 = 'base64';

const USER_DATA_PREFIX = 'jl-chrome-';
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
const KILL_SIGNAL = 'SIGKILL';
const REDUCED_MOTION = { name: 'prefers-reduced-motion', value: 'reduce' };
const LIGHT_THEME = { name: 'prefers-color-scheme', value: 'light' };
const FONTS_READY = 'document.fonts.ready.then(() => true)';

export const ChromeStep = {
  Server: 'step 2, serve out/',
  Chrome: 'step 3, start Chrome',
} as const;
export type ChromeStep = (typeof ChromeStep)[keyof typeof ChromeStep];

export const ChromeError = {
  NoPort: 'the server has no port',
  NoDevTools: 'Chrome stopped before it gave its DevTools address',
  SocketClosed: 'the DevTools connection closed',
  NoTarget: 'Chrome gave no target for the page',
  NoSession: 'Chrome gave no session for the page',
  NoMessage: 'Chrome gave no message',
} as const;
export type ChromeError = (typeof ChromeError)[keyof typeof ChromeError];

export const Media = {
  Print: 'print',
  Screen: 'screen',
} as const;
export type Media = (typeof Media)[keyof typeof Media];

const ContentType = {
  [HTML_EXTENSION]: 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
} as const;

export const DevTools = {
  CreateTarget: 'Target.createTarget',
  AttachToTarget: 'Target.attachToTarget',
  EnablePage: 'Page.enable',
  EmulateMedia: 'Emulation.setEmulatedMedia',
  EmulateScreen: 'Emulation.setDeviceMetricsOverride',
  Navigate: 'Page.navigate',
  LoadEventFired: 'Page.loadEventFired',
  Evaluate: 'Runtime.evaluate',
  PrintToPdf: 'Page.printToPDF',
  CaptureScreenshot: 'Page.captureScreenshot',
} as const;
export type DevTools = (typeof DevTools)[keyof typeof DevTools];

export const missingChrome = (path: string): string =>
  `Chrome is not at ${path}: set ${CHROME_PATH_VARIABLE} to the path of Chrome.`;

export const timedOut = (limitMs: number): string =>
  `took more than ${formatCount(limitMs)}ms`;

export const stepStopped = (step: string, message: string): string =>
  `${step}: ${message}`;

export const devToolsFailed = (method: DevTools, message: string): string =>
  `${method} failed: ${message}`;

export interface Stoppable {
  readonly stop: () => Promise<void>;
}

export interface PageServer extends Stoppable {
  readonly origin: string;
}

export interface ChromeParts<Page extends Stoppable> {
  readonly startServer: (
    folder: string,
    signal: AbortSignal,
  ) => Promise<PageServer>;
  readonly startChrome: (
    chromePath: string,
    userDataFolder: string,
    signal: AbortSignal,
  ) => Promise<Page>;
}

export interface ChromeRun {
  readonly root: string;
  readonly chromePath: string;
  readonly timeLimitMs: number;
}

export interface RunProblem {
  readonly problem: string;
}

export const fail = (message: string): never => {
  throw new Error(message);
};

export const stopAt = (step: string, message: string): never =>
  fail(stepStopped(step, message));

export const within = async <Result>(
  step: string,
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
  step: ChromeStep,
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

export const withServerAndChrome = async <Page extends Stoppable, Result>(
  { root, chromePath, timeLimitMs }: ChromeRun,
  parts: ChromeParts<Page>,
  use: (server: PageServer, page: Page) => Promise<Result | RunProblem>,
): Promise<Result | RunProblem> => {
  if (!existsSync(chromePath)) return { problem: missingChrome(chromePath) };
  const userDataFolder = mkdtempSync(join(tmpdir(), USER_DATA_PREFIX));
  try {
    return await withResource(
      ChromeStep.Server,
      timeLimitMs,
      (signal) => parts.startServer(join(root, OUT_FOLDER), signal),
      (server) =>
        withResource(
          ChromeStep.Chrome,
          timeLimitMs,
          (signal) => parts.startChrome(chromePath, userDataFolder, signal),
          (page) => use(server, page),
        ),
    );
  } catch (error) {
    return { problem: messageOf(error) };
  } finally {
    rmSync(userDataFolder, { recursive: true, force: true });
  }
};

export interface FileToWrite {
  readonly path: string;
  readonly content: Uint8Array | string;
}

export const writeInOrder = (
  root: string,
  files: ReadonlyArray<FileToWrite>,
  notRenamed: (left: ReadonlyArray<string>, message: string) => string,
): void => {
  const temporaryOf = (file: FileToWrite): string =>
    `${join(root, file.path)}${TEMPORARY_SUFFIX}`;
  try {
    files.forEach((file) =>
      mkdirSync(dirname(join(root, file.path)), { recursive: true }),
    );
    files.forEach((file) => writeFileSync(temporaryOf(file), file.content));
    files.forEach((file, index) => {
      try {
        renameSync(temporaryOf(file), join(root, file.path));
      } catch (error) {
        fail(
          notRenamed(
            files.slice(index).map((left) => left.path),
            messageOf(error),
          ),
        );
      }
    });
  } finally {
    files.forEach((file) =>
      rmSync(temporaryOf(file), { force: true, recursive: true }),
    );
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
        rejectServer(new Error(ChromeError.NoPort));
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

export type Message = Readonly<Record<string, unknown>>;

export const isMessage = (value: unknown): value is Message =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const textOf = (value: unknown): string =>
  typeof value === 'string' ? value : ChromeError.NoMessage;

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

const closedError = (): Error => new Error(ChromeError.SocketClosed);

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

export interface ChromeTab extends Stoppable {
  readonly send: (method: DevTools, params?: Message) => Promise<Message>;
  readonly waitFor: (method: DevTools) => Promise<void>;
  readonly evaluate: (expression: string) => Promise<unknown>;
}

export const tabOf = (
  browser: DevToolsConnection,
  sessionId: string,
  stop: () => Promise<void>,
): ChromeTab => {
  const send = (method: DevTools, params: Message = {}) =>
    browser.send(method, params, sessionId);
  return {
    send,
    waitFor: (method) => browser.waitFor(method, sessionId),
    evaluate: async (expression) => {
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
    },
    stop,
  };
};

export const openPage = async (
  tab: ChromeTab,
  url: string,
  media: Media,
): Promise<void> => {
  await tab.send(DevTools.EnablePage);
  await tab.send(DevTools.EmulateMedia, {
    media,
    features: [REDUCED_MOTION, LIGHT_THEME],
  });
  const loaded = tab.waitFor(DevTools.LoadEventFired);
  const navigation = await tab.send(DevTools.Navigate, { url });
  if (typeof navigation.errorText === 'string')
    fail(devToolsFailed(DevTools.Navigate, navigation.errorText));
  await loaded;
  await tab.evaluate(FONTS_READY);
};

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
      rejectAddress(new Error(ChromeError.NoDevTools));
      return;
    }
    const lines = createInterface({ input: stderr });
    const onExit = () => rejectAddress(new Error(ChromeError.NoDevTools));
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

const attachedTab = async (
  browser: DevToolsConnection,
  stop: () => Promise<void>,
): Promise<ChromeTab> => {
  const target = await browser.send(DevTools.CreateTarget, {
    url: BLANK_PAGE,
  });
  if (typeof target.targetId !== 'string') fail(ChromeError.NoTarget);
  const attached = await browser.send(DevTools.AttachToTarget, {
    targetId: target.targetId,
    flatten: true,
  });
  return typeof attached.sessionId === 'string'
    ? tabOf(browser, attached.sessionId, stop)
    : fail(ChromeError.NoSession);
};

export const startChrome = async (
  chromePath: string,
  userDataFolder: string,
  signal: AbortSignal,
): Promise<ChromeTab> => {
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
  return attachedTab(connectionOf(socket), stop).catch(
    async (error: unknown) => {
      await stop();
      throw error;
    },
  );
};

export type Environment = Readonly<Record<string, string | undefined>>;

export const chromePathOf = (environment: Environment): string =>
  environment[CHROME_PATH_VARIABLE] ?? DEFAULT_CHROME_PATH;
