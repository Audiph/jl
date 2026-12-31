import { describe, expect, it } from 'vitest';
import {
  CheckInPhase,
  type CheckInView,
  clicked,
  escaped,
  filled,
  FillStart,
  FIRST_CHECK_IN,
  isHeld,
  pointedDown,
  pressed,
  released,
} from '../check-in-steps';

const TOOL_CLICK = clicked(true);
const POINTER_CLICK = clicked(false);

const DOWN = pointedDown({ isReader: false, isMainButton: true });
const OTHER_BUTTON_DOWN = pointedDown({ isReader: false, isMainButton: false });
const READER_DOWN = pointedDown({ isReader: true, isMainButton: true });

const HELD = DOWN(FIRST_CHECK_IN);
const PRESSED = pressed(FIRST_CHECK_IN);
const DONE = filled(HELD);

interface Step {
  readonly name: string;
  readonly step: (view: CheckInView) => CheckInView;
}

const STEPS_WITH_NO_FILL: ReadonlyArray<Step> = [
  { name: 'pointedDown', step: DOWN },
  { name: 'pointedDown of a different button', step: OTHER_BUTTON_DOWN },
  { name: 'pointedDown of a screen reader', step: READER_DOWN },
  { name: 'released', step: released },
  { name: 'pressed', step: pressed },
  { name: 'clicked by a pointer', step: POINTER_CLICK },
  { name: 'clicked by a key or a tool', step: TOOL_CLICK },
  { name: 'escaped', step: escaped },
];

describe('the steps of the check-in (index-lab R-08 to R-12, I-02)', () => {
  it('starts open', () => {
    expect(FIRST_CHECK_IN).toEqual({
      phase: CheckInPhase.Open,
      startedBy: undefined,
      phaseAtDown: CheckInPhase.Open,
      isReaderDown: false,
    });
  });

  it('a pointer that goes down starts a fill, and its release ends it', () => {
    expect(HELD.phase).toBe(CheckInPhase.Filling);
    expect(HELD.startedBy).toBe(FillStart.Pointer);
    expect(isHeld(HELD)).toBe(true);
    expect(released(HELD).phase).toBe(CheckInPhase.Open);
  });

  it('a different button and a screen reader start no fill when they go down', () => {
    expect(OTHER_BUTTON_DOWN(FIRST_CHECK_IN).phase).toBe(CheckInPhase.Open);
    expect(READER_DOWN(FIRST_CHECK_IN).phase).toBe(CheckInPhase.Open);
  });

  it('a release does not end a fill that a press started', () => {
    expect(isHeld(PRESSED)).toBe(false);
    expect(released(PRESSED)).toBe(PRESSED);
  });

  it('a press starts a fill, a second one ends it, and one in Done is Undo', () => {
    expect(PRESSED.phase).toBe(CheckInPhase.Filling);
    expect(PRESSED.startedBy).toBe(FillStart.Press);
    expect(pressed(PRESSED).phase).toBe(CheckInPhase.Open);
    expect(pressed(DONE).phase).toBe(CheckInPhase.Open);
  });

  it('only a full fill gives Done: every other step from every phase gives a different phase or keeps Done', () => {
    expect(filled(HELD).phase).toBe(CheckInPhase.Done);
    expect(filled(PRESSED).phase).toBe(CheckInPhase.Done);
    expect(filled(FIRST_CHECK_IN)).toBe(FIRST_CHECK_IN);
    expect(filled(DONE)).toBe(DONE);
    expect(
      [FIRST_CHECK_IN, HELD, PRESSED].flatMap((view) =>
        STEPS_WITH_NO_FILL.filter(
          ({ step }) => step(view).phase === CheckInPhase.Done,
        ).map(({ name }) => name),
      ),
    ).toEqual([]);
  });

  it('the click after a full hold does nothing, and the click after it is Undo', () => {
    const afterHold = POINTER_CLICK(released(DONE));
    expect(afterHold.phase).toBe(CheckInPhase.Done);
    expect(POINTER_CLICK(DOWN(afterHold)).phase).toBe(CheckInPhase.Open);
  });

  it('a click of a pointer ends a fill that a press started, and starts none', () => {
    expect(POINTER_CLICK(DOWN(PRESSED)).phase).toBe(CheckInPhase.Open);
    expect(POINTER_CLICK(released(HELD)).phase).toBe(CheckInPhase.Open);
  });

  it('a click of a tool, and a click after a pointer of a screen reader, are each one press', () => {
    expect(TOOL_CLICK(FIRST_CHECK_IN).startedBy).toBe(FillStart.Press);
    const readerClick = POINTER_CLICK(READER_DOWN(FIRST_CHECK_IN));
    expect(readerClick.startedBy).toBe(FillStart.Press);
    expect(readerClick.isReaderDown).toBe(false);
  });

  it('a click of a tool is Undo in Done, also with no pointer that went down in Done', () => {
    expect(DONE.phaseAtDown).toBe(CheckInPhase.Open);
    expect(TOOL_CLICK(DONE).phase).toBe(CheckInPhase.Open);
  });

  it('a tool that sends a pointer and a click is one press, because the release returns the first fill', () => {
    const pressedByTool = TOOL_CLICK(released(DOWN(FIRST_CHECK_IN)));
    expect(pressedByTool.phase).toBe(CheckInPhase.Filling);
    expect(pressedByTool.startedBy).toBe(FillStart.Press);
    expect(TOOL_CLICK(released(DOWN(pressedByTool))).phase).toBe(
      CheckInPhase.Open,
    );
  });

  it('Escape ends a fill and changes nothing in Open and in Done', () => {
    expect(escaped(HELD).phase).toBe(CheckInPhase.Open);
    expect(escaped(PRESSED).phase).toBe(CheckInPhase.Open);
    expect(escaped(FIRST_CHECK_IN)).toBe(FIRST_CHECK_IN);
    expect(escaped(DONE)).toBe(DONE);
  });
});
