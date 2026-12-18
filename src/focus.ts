import { MAIN_ID } from './routes';

interface ClickKeys {
  readonly metaKey: boolean;
  readonly ctrlKey: boolean;
  readonly shiftKey: boolean;
  readonly altKey: boolean;
}

const HASH = '#';

export const FOCUS_TARGET_TAB_INDEX = -1;

export const FOCUS_TARGET_CLASS = 'focus:outline-none';

export const routeFocusId = (hash: string): string =>
  hash === '' ? MAIN_ID : hash.slice(HASH.length);

export const samePageTargetId = (
  href: string,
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

export const focusWithoutScroll = (id: string): void =>
  document.getElementById(id)?.focus({ preventScroll: true });
