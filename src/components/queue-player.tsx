'use client';

import { useEffect, useState } from 'react';
import type { QueueText, QueueTrack } from '../copy';
import { LAB_CARD } from './lab-card';
import {
  advanced,
  BotPhase,
  FIRST_QUEUE,
  isBarMoving,
  labelView,
  pauseToggled,
  phaseMs,
  type QueueView,
  restarted,
} from './queue-steps';
import { SwapIcon } from './swap-icon';
import { useHydrated } from './use-hydrated';

interface QueuePlayerProps {
  readonly station: QueueText;
  readonly channel: QueueText;
  readonly pauseName: QueueText;
  readonly playName: QueueText;
  readonly liveWord: QueueText;
  readonly offlineWord: QueueText;
  readonly tracks: ReadonlyArray<QueueTrack>;
  readonly labels: Readonly<Record<BotPhase, QueueText>>;
}

const BOT_PHASES: ReadonlyArray<BotPhase> = Object.values(BotPhase);
const STATUS_LINE = 'col-start-1 row-start-1 flex items-center gap-1.5';

export const QueuePlayer = ({
  station,
  channel,
  pauseName,
  playName,
  liveWord,
  offlineWord,
  tracks,
  labels,
}: QueuePlayerProps) => {
  const isHydrated = useHydrated();
  const [view, setView] = useState<QueueView>(FIRST_QUEUE);
  const { phase, isPaused } = view;
  const isLive = phase === BotPhase.Live;
  const isOffline = phase === BotPhase.Restarting;

  useEffect(() => {
    const ms = phaseMs(phase);
    if (ms === undefined) return;
    const timer = setTimeout(() => setView(advanced), ms);
    return () => clearTimeout(timer);
  }, [phase]);

  return (
    <div data-phase={phase} className={`lab-player ${LAB_CARD}`}>
      <div className="flex items-center gap-3">
        <button
          type="button"
          data-slot="button"
          aria-label={isPaused ? playName : pauseName}
          onClick={() => setView(pauseToggled)}
          className="grid size-9 shrink-0 place-items-center rounded-4xl border border-transparent bg-foreground text-background"
        >
          <span aria-hidden="true" className="grid size-4">
            <SwapIcon isShown={!isPaused} fill="currentColor">
              <rect x="3.5" y="3" width="3" height="10" rx="1" />
              <rect x="9.5" y="3" width="3" height="10" rx="1" />
            </SwapIcon>
            <SwapIcon isShown={isPaused} fill="currentColor">
              <path d="M5 3.2v9.6a.6.6 0 0 0 .9.5l8-4.8a.6.6 0 0 0 0-1l-8-4.8a.6.6 0 0 0-.9.5z" />
            </SwapIcon>
          </span>
        </button>
        <div className="min-w-0 flex-1">
          <p className="font-medium text-foreground">{station}</p>
          <p>{channel}</p>
        </div>
        <div className="grid type-value">
          <p className={`justify-self-end ${STATUS_LINE}`}>
            <span className="lab-dot size-1.5 rounded-4xl" />
            {isOffline ? offlineWord : liveWord}
          </p>
          <span aria-hidden="true" className={`invisible ${STATUS_LINE}`}>
            <span className="size-1.5" />
            {offlineWord}
          </span>
        </div>
      </div>
      <div className="lab-track mt-3.5 mb-1.5 h-0.75 overflow-clip rounded-4xl">
        <div
          data-moving={isBarMoving(view, isHydrated) ? '' : undefined}
          className="lab-bar h-full origin-left"
        />
      </div>
      <ol role="list" aria-hidden={isOffline ? true : undefined}>
        {tracks.map(({ title, time }) => (
          <li key={title} className="lab-line flex justify-between gap-4 py-1">
            <span>{title}</span>
            <span className="type-value">{time}</span>
          </li>
        ))}
      </ol>
      <button
        type="button"
        data-slot="button"
        aria-disabled={isLive ? undefined : true}
        onClick={() => setView(restarted)}
        className={`mt-3 block h-8.5 w-full rounded-4xl border border-input font-medium text-foreground select-none${isLive ? ' bg-background hover:bg-muted' : ''}`}
      >
        <span className="grid size-full place-items-center overflow-clip rounded-4xl">
          {BOT_PHASES.map((label) => {
            const { place, isRead } = labelView(label, phase);
            return (
              <span
                key={label}
                data-place={place}
                aria-hidden={isRead ? undefined : true}
                className="lab-label col-start-1 row-start-1"
              >
                {labels[label]}
              </span>
            );
          })}
        </span>
      </button>
      <p role="status" className="sr-only">
        {isLive ? null : labels[phase]}
      </p>
    </div>
  );
};
