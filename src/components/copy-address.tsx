'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import type { ContactText } from '../copy';
import { PRESS, PRESS_FACE } from './button';
import { CONTACT_ADDRESS } from '../site';
import {
  copyText,
  CopyStatus,
  type CopyView,
  expired,
  FIRST_VIEW,
  settled,
  started,
} from './copy-steps';

export const COPIED_MS = 2_000;

interface CopyAddressProps {
  readonly copyLabel: ContactText;
  readonly copiedLabel: ContactText;
  readonly refusedLine: ContactText;
}

const subscribeToNothing = (): (() => void) => () => undefined;

const useHydrated = (): boolean =>
  useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  );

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
    <div className="flex grow basis-0 flex-col items-start gap-2">
      <button
        type="button"
        onClick={copy}
        className={`${PRESS} select-none ${hydrated ? 'visible' : 'invisible'}`}
      >
        <span
          className={`grid border border-input px-4 whitespace-nowrap text-primary group-hover:border-primary-hover group-hover:text-primary-hover motion-reduce:group-active:border-primary-hover motion-reduce:group-active:text-primary-hover ${PRESS_FACE}`}
        >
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
          <span key={view.attempt} className="sr-only">
            {copiedLabel}
          </span>
        ) : null}
        {view.status === CopyStatus.Refused ? (
          <span key={view.attempt}>{refusedLine}</span>
        ) : null}
      </p>
    </div>
  );
};
