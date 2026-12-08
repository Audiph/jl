import { type Mock, vi } from 'vitest';

const NO_FRAME = 0;
const FRAME_ID = 1;
const FRAME_TIME = 0;

export interface HeldFrames {
  readonly run: () => void;
  readonly cancel: Mock;
}

export const runFramesAtOnce = (): void => {
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    callback(FRAME_TIME);
    return FRAME_ID;
  });
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
};

export const holdFrames = (): HeldFrames => {
  const held = new Map<number, FrameRequestCallback>();
  const cancel = vi.fn((id: number) => held.delete(id));
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    const id = Math.max(NO_FRAME, ...held.keys()) + FRAME_ID;
    held.set(id, callback);
    return id;
  });
  vi.stubGlobal('cancelAnimationFrame', cancel);
  return {
    run: () => {
      const callbacks = Array.from(held.values());
      held.clear();
      callbacks.forEach((callback) => callback(FRAME_TIME));
    },
    cancel,
  };
};
