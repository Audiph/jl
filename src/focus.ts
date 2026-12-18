import { MAIN_ID, type Route } from './routes';

interface ClickKeys {
  readonly metaKey: boolean;
  readonly ctrlKey: boolean;
  readonly shiftKey: boolean;
  readonly altKey: boolean;
}

const HASH = '#';

export const FOCUS_TARGET_TAB_INDEX = -1;

export const FOCUS_TARGET_CLASS = 'focus:outline-none';

export const routeFocusIds = (hash: string): ReadonlyArray<string> =>
  hash === '' ? [MAIN_ID] : [hash.slice(HASH.length), MAIN_ID];

export const movesFocus = (
  shown: string,
  pathname: string,
  traversedTo: string | undefined,
): boolean => shown !== pathname && traversedTo !== pathname;

export const samePageTargetId = (
  href: Route,
  pathname: string,
): string | undefined => {
  const [path, id = ''] = href.split(HASH);
  return path === pathname && id !== '' ? id : undefined;
};

export const isModifiedClick = ({
  metaKey,
  ctrlKey,
  shiftKey,
  altKey,
}: ClickKeys): boolean => metaKey || ctrlKey || shiftKey || altKey;

export const focusFirstWithoutScroll = (ids: ReadonlyArray<string>): void =>
  ids
    .map((id) => document.getElementById(id))
    .find((element) => element !== null)
    ?.focus({ preventScroll: true });
