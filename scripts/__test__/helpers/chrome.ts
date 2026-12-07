import { readdirSync } from 'node:fs';
import { vi } from 'vitest';
import {
  type ChromeTab,
  type DevTools,
  type DevToolsConnection,
  type Message,
  tabOf,
  TEMPORARY_SUFFIX,
} from '../../local-chrome.ts';

export const SESSION_ID = 'session-1';
export const SHORT_LIMIT_MS = 10;
export const LOCAL_ORIGIN = 'http://127.0.0.1:4000';

export type Answers = Readonly<Record<string, Message>>;

export interface AnsweringConnection extends DevToolsConnection {
  readonly calls: () => ReadonlyArray<ReadonlyArray<unknown>>;
}

export interface AnsweringTab extends ChromeTab {
  readonly calls: () => ReadonlyArray<ReadonlyArray<unknown>>;
}

export const never = <Result>(): Promise<Result> =>
  new Promise(() => undefined);

export const connectionAnswering = (answers: Answers): AnsweringConnection => {
  const send = vi.fn((method: DevTools, _params?: Message) =>
    Promise.resolve(answers[method] ?? {}),
  );
  return {
    send,
    waitFor: () => Promise.resolve(),
    calls: () => send.mock.calls,
  };
};

export const tabAnswering = (answers: Answers): AnsweringTab => {
  const connection = connectionAnswering(answers);
  return {
    ...tabOf(connection, SESSION_ID, () => Promise.resolve()),
    calls: connection.calls,
  };
};

export const methodsOf = (tab: AnsweringTab): ReadonlyArray<unknown> =>
  tab.calls().map(([method]) => method);

export const temporaryFilesIn = (root: string): ReadonlyArray<string> =>
  readdirSync(root, { recursive: true, encoding: 'utf8' }).filter((path) =>
    path.endsWith(TEMPORARY_SUFFIX),
  );
