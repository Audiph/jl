'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import type { ContactText } from '../copy';
import { CONTACT_ADDRESS } from '../site';

export const COPIED_MS = 2_000;

export enum CopyStatus {
  None = 'none',
  Copied = 'copied',
  Refused = 'refused',
}

export interface CopyView {
  readonly attempt: number;
  readonly copied: boolean;
  readonly status: CopyStatus;
}

interface CopyAddressProps {
  readonly copyLabel: ContactText;
  readonly copiedLabel: ContactText;
  readonly refusedLine: ContactText;
}

const FIRST_VIEW: CopyView = {
  attempt: 0,
  copied: false,
  status: CopyStatus.None,
};

const subscribeToNothing = (): (() => void) => () => undefined;

const useHydrated = (): boolean =>
  useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  );

export const copyText = (
  clipboard: Clipboard | undefined,
  text: string,
): Promise<CopyStatus> =>
  clipboard === undefined
    ? Promise.resolve(CopyStatus.Refused)
    : clipboard.writeText(text).then(
        () => CopyStatus.Copied,
        () => CopyStatus.Refused,
      );

export const started =
  (attempt: number) =>
  (view: CopyView): CopyView => ({
    ...view,
    attempt,
    status: CopyStatus.None,
  });

export const settled =
  (attempt: number, status: CopyStatus) =>
  (view: CopyView): CopyView =>
    view.attempt === attempt
      ? { attempt, copied: status === CopyStatus.Copied, status }
      : view;

export const expired = (view: CopyView): CopyView => ({
  ...view,
  copied: false,
  status: CopyStatus.None,
});

export const CopyAddress = ({
  copyLabel,
  copiedLabel,
  refusedLine,
}: CopyAddressProps) => {
  const hydrated = useHydrated();
  const [view, setView] = useState<CopyView>(FIRST_VIEW);

  useEffect(() => {
    if (!view.copied) return;
    const timer = setTimeout(() => setView(expired), COPIED_MS);
    return () => clearTimeout(timer);
  }, [view.copied, view.attempt]);

  const copy = () => {
    const attempt = view.attempt + 1;
    setView(started(attempt));
    void copyText(navigator.clipboard, CONTACT_ADDRESS).then((status) =>
      setView(settled(attempt, status)),
    );
  };

  return (
    <div className="flex flex-col items-start gap-2">
      <button
        type="button"
        onClick={copy}
        className={`group inline-flex duration-150 ease-out motion-safe:transition-transform motion-safe:active:scale-97 ${hydrated ? 'visible' : 'invisible'}`}
      >
        <span className="grid min-h-11 items-center border border-input px-4 text-body text-primary transition-colors duration-150 ease-standard group-hover:border-primary-hover group-hover:text-primary-hover motion-reduce:group-active:border-primary-hover motion-reduce:group-active:text-primary-hover">
          <span
            className={`col-start-1 row-start-1${view.copied ? ' invisible' : ''}`}
          >
            {copyLabel}
          </span>
          <span
            className={`col-start-1 row-start-1${view.copied ? '' : ' invisible'}`}
          >
            {copiedLabel}
          </span>
        </span>
      </button>
      <p role="status" className="text-body text-muted-foreground">
        {view.status === CopyStatus.Copied ? (
          <span className="sr-only">{copiedLabel}</span>
        ) : null}
        {view.status === CopyStatus.Refused ? refusedLine : null}
      </p>
    </div>
  );
};
