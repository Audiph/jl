export enum BotPhase {
  Live = 'live',
  Restarting = 'restarting',
  Restored = 'restored',
}

export enum LabelPlace {
  Shown = 'shown',
  Below = 'below',
  Above = 'above',
}

export interface QueueView {
  readonly phase: BotPhase;
  readonly isPaused: boolean;
}

export interface LabelView {
  readonly place: LabelPlace;
  readonly isRead: boolean;
}

export const OFFLINE_MS = 1_500;
export const RESTORED_MS = 1_700;

export const FIRST_QUEUE: QueueView = { phase: BotPhase.Live, isPaused: false };

const NEXT_PHASE: Readonly<Record<BotPhase, BotPhase>> = {
  [BotPhase.Live]: BotPhase.Live,
  [BotPhase.Restarting]: BotPhase.Restored,
  [BotPhase.Restored]: BotPhase.Live,
};

const PHASE_BEFORE: Readonly<Record<BotPhase, BotPhase>> = {
  [BotPhase.Live]: BotPhase.Restored,
  [BotPhase.Restarting]: BotPhase.Live,
  [BotPhase.Restored]: BotPhase.Restarting,
};

const PHASE_MS: Readonly<Record<BotPhase, number | undefined>> = {
  [BotPhase.Live]: undefined,
  [BotPhase.Restarting]: OFFLINE_MS,
  [BotPhase.Restored]: RESTORED_MS,
};

export const phaseMs = (phase: BotPhase): number | undefined => PHASE_MS[phase];

export const restarted = (view: QueueView): QueueView =>
  view.phase === BotPhase.Live ? { ...view, phase: BotPhase.Restarting } : view;

export const advanced = (view: QueueView): QueueView => ({
  ...view,
  phase: NEXT_PHASE[view.phase],
});

export const pauseToggled = (view: QueueView): QueueView => ({
  ...view,
  isPaused: !view.isPaused,
});

export const isBarMoving = (view: QueueView, isHydrated: boolean): boolean =>
  isHydrated && !view.isPaused && view.phase !== BotPhase.Restarting;

const placeOf = (label: BotPhase, phase: BotPhase): LabelPlace => {
  if (label === phase) return LabelPlace.Shown;
  return label === PHASE_BEFORE[phase] ? LabelPlace.Below : LabelPlace.Above;
};

export const labelView = (label: BotPhase, phase: BotPhase): LabelView => {
  const place = placeOf(label, phase);
  return { place, isRead: place === LabelPlace.Shown };
};
