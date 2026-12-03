export enum FocusMove {
  Stay = 'stay',
  Centre = 'centre',
  Top = 'top',
}

export interface VerticalBox {
  readonly top: number;
  readonly bottom: number;
}

export interface LinkClick {
  readonly target: EventTarget | null;
  readonly defaultPrevented: boolean;
  readonly button: number;
  readonly altKey: boolean;
  readonly ctrlKey: boolean;
  readonly metaKey: boolean;
  readonly shiftKey: boolean;
}

export interface PageAddress {
  readonly origin: string;
  readonly pathname: string;
}

const FRAGMENT_MARK = '#';
const LINK_SELECTOR = 'a';
const PRIMARY_BUTTON = 0;
const SAME_BROWSING_CONTEXT = '_self';
const DOWNLOAD_ATTRIBUTE = 'download';

export const isBelowScreen = (top: number, viewportHeight: number): boolean =>
  top >= viewportHeight;

export const focusMoveOf = (
  box: VerticalBox,
  padding: number,
  viewportHeight: number,
): FocusMove => {
  if (box.top >= padding && box.bottom <= viewportHeight) return FocusMove.Stay;
  return box.bottom - box.top > viewportHeight - padding
    ? FocusMove.Top
    : FocusMove.Centre;
};

export const decodedFragment = (hash: string): string | null => {
  const fragment = hash.startsWith(FRAGMENT_MARK) ? hash.slice(1) : hash;
  if (fragment === '') return null;
  try {
    return decodeURIComponent(fragment);
  } catch {
    return null;
  }
};

export const targetOf = (
  hash: string,
  content: Element,
): HTMLElement | null => {
  const id = decodedFragment(hash);
  const target = id === null ? null : content.ownerDocument.getElementById(id);
  return target !== null && content.contains(target) ? target : null;
};

const opensElsewhere = (link: HTMLAnchorElement): boolean =>
  (link.target !== '' && link.target !== SAME_BROWSING_CONTEXT) ||
  link.hasAttribute(DOWNLOAD_ATTRIBUTE);

const hasModifier = (click: LinkClick): boolean =>
  click.altKey || click.ctrlKey || click.metaKey || click.shiftKey;

export const sameDocumentHashOf = (
  click: LinkClick,
  address: PageAddress,
): URL | null => {
  if (click.defaultPrevented || click.button !== PRIMARY_BUTTON) return null;
  if (hasModifier(click) || !(click.target instanceof Element)) return null;
  const link = click.target.closest(LINK_SELECTOR);
  if (!(link instanceof HTMLAnchorElement) || opensElsewhere(link)) return null;
  const href = link.getAttribute('href');
  if (!href || href.startsWith(FRAGMENT_MARK)) return null;
  const url = new URL(link.href);
  const samePage =
    url.origin === address.origin && url.pathname === address.pathname;
  return samePage && url.hash !== '' ? url : null;
};
