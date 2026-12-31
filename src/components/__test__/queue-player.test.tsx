import { act, fireEvent, render, screen } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { classesOf } from '../../__test__/helpers/classes';
import { QUEUE_TRACKS, QueueText } from '../../copy';
import { QueuePlayer } from '../queue-player';
import { BotPhase, OFFLINE_MS, RESTORED_MS } from '../queue-steps';

const ONE_MS = 1;

const PLAYER = (
  <QueuePlayer
    station={QueueText.Station}
    channel={QueueText.Channel}
    pauseName={QueueText.Pause}
    playName={QueueText.Play}
    liveWord={QueueText.Live}
    offlineWord={QueueText.Offline}
    tracks={QUEUE_TRACKS}
    labels={{
      [BotPhase.Live]: QueueText.Restart,
      [BotPhase.Restarting]: QueueText.Restarting,
      [BotPhase.Restored]: QueueText.Restored,
    }}
  />
);

const partOf = (selector: string): Element | null =>
  document.querySelector(selector);

const restartOf = (): HTMLElement => {
  const [, restart] = screen.getAllByRole('button');
  return restart as HTMLElement;
};

const statusWordOf = (): string | null | undefined =>
  partOf('.lab-dot')?.parentElement?.textContent;

const isBarRunning = (): boolean =>
  partOf('.lab-bar')?.hasAttribute('data-moving') ?? false;

interface Shown {
  readonly name: string | undefined;
  readonly status: string | null;
  readonly word: string | null | undefined;
  readonly isListHidden: boolean;
  readonly isDisabled: boolean;
}

const shown = (): Shown => ({
  name: screen
    .getAllByRole('button')
    .map((button) =>
      Array.from(button.querySelectorAll('.lab-label:not([aria-hidden])'))
        .map((label) => label.textContent)
        .join(),
    )
    .at(-1),
  status: screen.getByRole('status').textContent,
  word: statusWordOf(),
  isListHidden: partOf('ol')?.getAttribute('aria-hidden') === 'true',
  isDisabled: restartOf().getAttribute('aria-disabled') === 'true',
});

const LIVE: Shown = {
  name: QueueText.Restart,
  status: '',
  word: QueueText.Live,
  isListHidden: false,
  isDisabled: false,
};
const RESTARTING: Shown = {
  name: QueueText.Restarting,
  status: QueueText.Restarting,
  word: QueueText.Offline,
  isListHidden: true,
  isDisabled: true,
};
const RESTORED: Shown = {
  name: QueueText.Restored,
  status: QueueText.Restored,
  word: QueueText.Live,
  isListHidden: false,
  isDisabled: true,
};

const advance = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('QueuePlayer, a restart (index-lab R-15, R-16, R-24, I-04)', () => {
  it('is offline for 1.5s, says that the queue is restored for 1.7s, and is live again', () => {
    render(PLAYER);
    expect(shown()).toEqual(LIVE);
    fireEvent.click(restartOf());
    expect(shown()).toEqual(RESTARTING);
    advance(OFFLINE_MS - ONE_MS);
    expect(shown()).toEqual(RESTARTING);
    advance(ONE_MS);
    expect(shown()).toEqual(RESTORED);
    advance(RESTORED_MS - ONE_MS);
    expect(shown()).toEqual(RESTORED);
    advance(ONE_MS);
    expect(shown()).toEqual(LIVE);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('three clicks in the sequence do not change its end', () => {
    render(PLAYER);
    fireEvent.click(restartOf());
    advance(OFFLINE_MS - ONE_MS);
    fireEvent.click(restartOf());
    fireEvent.click(restartOf());
    advance(ONE_MS);
    expect(shown()).toEqual(RESTORED);
    fireEvent.click(restartOf());
    advance(RESTORED_MS);
    expect(shown()).toEqual(LIVE);
  });

  it('keeps the button in the sequence, with no hover class and no disabled attribute', () => {
    render(PLAYER);
    const button = restartOf();
    expect(classesOf(button)).toContain('hover:bg-muted');
    fireEvent.click(button);
    expect(restartOf()).toBe(button);
    expect(button.hasAttribute('disabled')).toBe(false);
    expect(classesOf(button)).not.toContain('hover:bg-muted');
  });

  it('clears its timer when it goes', () => {
    const { unmount } = render(PLAYER);
    fireEvent.click(restartOf());
    expect(vi.getTimerCount()).toBe(1);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('has one status after the buttons, and not in one', () => {
    render(PLAYER);
    expect(screen.getAllByRole('status')).toHaveLength(1);
    expect(screen.getByRole('status').closest('button')).toBeNull();
    expect(restartOf().nextElementSibling).toBe(screen.getByRole('status'));
  });
});

describe('QueuePlayer, the pause (index-lab R-13, R-17, R-19)', () => {
  const roundButton = (name: QueueText): HTMLElement =>
    screen.getByRole('button', { name });

  it('stops and starts the bar, and changes its name', () => {
    render(PLAYER);
    expect(isBarRunning()).toBe(true);
    fireEvent.click(roundButton(QueueText.Pause));
    expect(isBarRunning()).toBe(false);
    fireEvent.click(roundButton(QueueText.Play));
    expect(isBarRunning()).toBe(true);
  });

  it('the bar stops while the bot is offline, and a pause before the restart is there after it', () => {
    render(PLAYER);
    fireEvent.click(restartOf());
    expect(isBarRunning()).toBe(false);
    expect(roundButton(QueueText.Pause)).toBeTruthy();
    advance(OFFLINE_MS);
    expect(isBarRunning()).toBe(true);
    advance(RESTORED_MS);
    fireEvent.click(roundButton(QueueText.Pause));
    fireEvent.click(restartOf());
    advance(OFFLINE_MS);
    expect(isBarRunning()).toBe(false);
    advance(RESTORED_MS);
    expect(isBarRunning()).toBe(false);
    expect(roundButton(QueueText.Play)).toBeTruthy();
  });

  it('answers a pause during the sequence', () => {
    render(PLAYER);
    fireEvent.click(restartOf());
    fireEvent.click(roundButton(QueueText.Pause));
    expect(roundButton(QueueText.Play)).toBeTruthy();
    advance(OFFLINE_MS);
    expect(isBarRunning()).toBe(false);
  });

  it('the server gives the three lines with a bar that does not move', () => {
    const html = renderToStaticMarkup(PLAYER);
    expect(html).toContain('lab-bar');
    expect(html).not.toContain('data-moving');
    expect(
      QUEUE_TRACKS.filter(
        ({ title, time }) => !html.includes(title) || !html.includes(time),
      ),
    ).toEqual([]);
  });

  it('shows the three lines in their sequence', () => {
    render(PLAYER);
    expect(
      Array.from(
        document.querySelectorAll('.lab-line'),
        (line) => line.textContent,
      ),
    ).toEqual(['Paper lanterns3:02', 'Low tide4:10', 'Second floor2:48']);
  });
});
