import { describe, expect, it } from 'vitest';
import {
  advanced,
  BotPhase,
  FIRST_QUEUE,
  isBarMoving,
  labelView,
  LabelPlace,
  OFFLINE_MS,
  pauseToggled,
  phaseMs,
  restarted,
  RESTORED_MS,
} from '../queue-steps';

const PHASES: ReadonlyArray<BotPhase> = Object.values(BotPhase);

describe('the steps of a restart (index-lab R-15 to R-17, I-03)', () => {
  it('goes from Live to Restarting for 1.5s, to Restored for 1.7s, and back to Live', () => {
    const restarting = restarted(FIRST_QUEUE);
    expect(restarting.phase).toBe(BotPhase.Restarting);
    expect(advanced(restarting).phase).toBe(BotPhase.Restored);
    expect(advanced(advanced(restarting)).phase).toBe(BotPhase.Live);
    expect(advanced(FIRST_QUEUE).phase).toBe(BotPhase.Live);
    expect(PHASES.map(phaseMs)).toEqual([undefined, OFFLINE_MS, RESTORED_MS]);
    expect([OFFLINE_MS, RESTORED_MS]).toEqual([1_500, 1_700]);
  });

  it.each([BotPhase.Restarting, BotPhase.Restored])(
    'a restart in the phase %s changes nothing',
    (phase) => {
      const view = { ...FIRST_QUEUE, phase };
      expect(restarted(view)).toBe(view);
    },
  );

  it('keeps the pause of the visitor in each phase', () => {
    const paused = pauseToggled(FIRST_QUEUE);
    expect(paused.isPaused).toBe(true);
    expect(advanced(advanced(restarted(paused)))).toEqual(paused);
    expect(pauseToggled(paused)).toEqual(FIRST_QUEUE);
  });

  it('the bar moves only after hydration, with no pause, and while the bot is not offline', () => {
    const moving = (isPaused: boolean, isHydrated: boolean) =>
      PHASES.filter((phase) => isBarMoving({ phase, isPaused }, isHydrated));
    expect(moving(false, true)).toEqual([BotPhase.Live, BotPhase.Restored]);
    expect(moving(true, true)).toEqual([]);
    expect(moving(false, false)).toEqual([]);
  });
});

describe('the three labels of the restart (index-lab I-04)', () => {
  it.each([
    [BotPhase.Live, [LabelPlace.Shown, LabelPlace.Above, LabelPlace.Below]],
    [
      BotPhase.Restarting,
      [LabelPlace.Below, LabelPlace.Shown, LabelPlace.Above],
    ],
    [BotPhase.Restored, [LabelPlace.Above, LabelPlace.Below, LabelPlace.Shown]],
  ])(
    'in %s the label of the phase shows, the one before it is below and the third is above',
    (phase, places) => {
      expect(PHASES.map((label) => labelView(label, phase).place)).toEqual(
        places,
      );
    },
  );

  it.each(PHASES)('in %s a screen reader reads exactly one label', (phase) => {
    expect(PHASES.filter((label) => labelView(label, phase).isRead)).toEqual([
      phase,
    ]);
  });
});
