'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import type { ContactText } from '../copy';
import { CONTACT_ADDRESS } from '../site';
import { CopyIcons } from './copy-icons';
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
  readonly buttonClass: string;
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
  buttonClass,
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
    <div className="flex grow basis-0 flex-col items-start print:hidden">
      <button
        type="button"
        data-slot="button"
        onClick={copy}
        className={`${buttonClass} ${hydrated ? 'visible' : 'invisible'}`}
      >
        <CopyIcons isCopied={view.copied} />
        <span className="grid">
          <span
            className={`col-start-1 row-start-1 justify-self-start${view.copied ? ' invisible' : ''}`}
          >
            {copyLabel}
          </span>
          <span
            className={`col-start-1 row-start-1 justify-self-start${view.copied ? '' : ' invisible'}`}
          >
            {copiedLabel}
          </span>
        </span>
      </button>
      <p role="status" className="text-muted-foreground">
        {view.status === CopyStatus.Copied ? (
          <span key={view.attempt} className="sr-only">
            {copiedLabel}
          </span>
        ) : null}
        {view.status === CopyStatus.Refused ? (
          <span key={view.attempt} className="mt-2 block">
            {refusedLine}
          </span>
        ) : null}
      </p>
    </div>
  );
};
