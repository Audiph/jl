export enum CheckInPhase {
  Open = 'open',
  Filling = 'filling',
  Done = 'done',
}

export enum FillStart {
  Pointer = 'pointer',
  Press = 'press',
}

export interface CheckInView {
  readonly phase: CheckInPhase;
  readonly startedBy: FillStart | undefined;
  readonly phaseAtDown: CheckInPhase;
  readonly isReaderDown: boolean;
}

export interface PointerDown {
  readonly isReader: boolean;
  readonly isMainButton: boolean;
}

export const FIRST_CHECK_IN: CheckInView = {
  phase: CheckInPhase.Open,
  startedBy: undefined,
  phaseAtDown: CheckInPhase.Open,
  isReaderDown: false,
};

const POINTERLESS_CLICK = 0;

const opened = (view: CheckInView): CheckInView => ({
  ...view,
  phase: CheckInPhase.Open,
  startedBy: undefined,
});

const filling = (view: CheckInView, startedBy: FillStart): CheckInView => ({
  ...view,
  phase: CheckInPhase.Filling,
  startedBy,
});

const isFillBy = (view: CheckInView, startedBy: FillStart): boolean =>
  view.phase === CheckInPhase.Filling && view.startedBy === startedBy;

export const isHeld = (view: CheckInView): boolean =>
  isFillBy(view, FillStart.Pointer);

export const pointedDown =
  ({ isReader, isMainButton }: PointerDown) =>
  (view: CheckInView): CheckInView => {
    const seen = { ...view, phaseAtDown: view.phase, isReaderDown: isReader };
    return !isReader && isMainButton && view.phase === CheckInPhase.Open
      ? filling(seen, FillStart.Pointer)
      : seen;
  };

export const released = (view: CheckInView): CheckInView =>
  isHeld(view) ? opened(view) : view;

export const pressed = (view: CheckInView): CheckInView =>
  view.phase === CheckInPhase.Open
    ? filling(view, FillStart.Press)
    : opened(view);

export const clicked =
  (detail: number) =>
  (view: CheckInView): CheckInView => {
    if (detail === POINTERLESS_CLICK || view.isReaderDown)
      return { ...pressed(view), isReaderDown: false };
    const isUndo =
      view.phase === CheckInPhase.Done &&
      view.phaseAtDown === CheckInPhase.Done;
    return isUndo || isFillBy(view, FillStart.Press) ? opened(view) : view;
  };

export const escaped = (view: CheckInView): CheckInView =>
  view.phase === CheckInPhase.Filling ? opened(view) : view;

export const filled = (view: CheckInView): CheckInView =>
  view.phase === CheckInPhase.Filling
    ? { ...view, phase: CheckInPhase.Done, startedBy: undefined }
    : view;
