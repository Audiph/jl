import { createEvent, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { classesOf, classListOf } from '../../__test__/helpers/classes';
import {
  FINGER,
  FINGER_WITH_NO_SIZE,
  type MeasuredInput,
  MOUSE,
  POINTER_INPUTS,
  READER_MOUSE,
  TOOL_CLICKS,
  VOICEOVER_ON_IOS,
} from '../../__test__/helpers/inputs';
import { CheckInText } from '../../copy';
import { CheckIn } from '../check-in';
import { CheckInPhase } from '../check-in-steps';
import { HIT_AREA } from '../hit-area';

const CODE = 'the code';
const KEY_CLICK = { detail: 0 };
const POINTER_CLICK = { detail: 1 };
const RIGHT_BUTTON = 2;

const buttonOf = (): HTMLElement => screen.getByRole('button');
const ticketOf = (): HTMLElement => buttonOf().parentElement as HTMLElement;
const phaseOf = (): string | undefined => ticketOf().dataset.phase;
const statusOf = (): HTMLElement => screen.getByRole('status');
const fillOf = (): Element =>
  buttonOf().querySelector('.lab-fill') as HTMLElement;

const withRunningTransitions = (count: number) =>
  Object.defineProperty(Element.prototype, 'getAnimations', {
    value: () => Array.from({ length: count }, () => ({})),
    configurable: true,
  });

const withElementBelowPointer = (find: () => Element | null) =>
  Object.defineProperty(document, 'elementFromPoint', {
    value: find,
    configurable: true,
  });

const down = (shape: object = MOUSE) =>
  fireEvent.pointerDown(buttonOf(), shape);
const up = () => fireEvent.pointerUp(buttonOf());
const click = (init: object = POINTER_CLICK) =>
  fireEvent.click(buttonOf(), init);
const endFill = () => fireEvent.transitionEnd(fillOf());
const keyDown = (key: string, repeat = false) =>
  fireEvent.keyDown(buttonOf(), { key, repeat });

const send = ({ down: shape, click: signs }: MeasuredInput) => {
  if (shape) {
    down(shape);
    up();
  }
  fireEvent(buttonOf(), new PointerEvent('click', { ...signs, bubbles: true }));
};

const pointerClick = () => {
  down();
  up();
  click();
};

const fullHold = () => {
  down();
  endFill();
  up();
  click();
};

beforeEach(() => {
  withRunningTransitions(0);
  withElementBelowPointer(buttonOf);
  render(
    <CheckIn
      visit={CheckInText.Visit}
      details={CheckInText.Details}
      openLine={CheckInText.NotCheckedIn}
      doneLine={CheckInText.CheckedIn}
      holdLabel={CheckInText.Hold}
      undoLabel={CheckInText.Undo}
      description={CheckInText.OnePress}
    >
      <p>{CODE}</p>
    </CheckIn>,
  );
});

afterEach(() => {
  vi.useRealTimers();
  Reflect.deleteProperty(Element.prototype, 'getAnimations');
  Reflect.deleteProperty(document, 'elementFromPoint');
});

describe('CheckIn at rest (index-lab R-08, R-22, R-24, R-31)', () => {
  it('shows the code, the visit, the state and the button with its description', () => {
    expect(screen.getByText(CODE)).toBeTruthy();
    expect(screen.getByText(CheckInText.Visit)).toBeTruthy();
    expect(screen.getByText(CheckInText.Details)).toBeTruthy();
    expect(statusOf().textContent).toBe(CheckInText.NotCheckedIn);
    expect(
      screen.getByRole('button', {
        name: CheckInText.Hold,
        description: CheckInText.OnePress,
      }),
    ).toBe(buttonOf());
    expect(phaseOf()).toBe(CheckInPhase.Open);
  });

  it('is 36px high with the hit area of the site, and its text cannot be selected', () => {
    expect(classesOf(buttonOf())).toEqual(
      expect.arrayContaining([
        'relative',
        'h-9',
        'w-full',
        'select-none',
        ...classListOf(HIT_AREA),
      ]),
    );
  });

  it('hides the second copy of the label and the check from a screen reader', () => {
    expect(fillOf().getAttribute('aria-hidden')).toBe('true');
    expect(statusOf().querySelector('svg')?.getAttribute('aria-hidden')).toBe(
      'true',
    );
  });
});

describe('a hold (index-lab R-08 to R-11, R-14, R-33, R-36)', () => {
  it.each([
    ['a mouse', MOUSE],
    ['a finger', FINGER],
    ['a finger with no contact size', FINGER_WITH_NO_SIZE],
  ])('of %s that stays to the end checks in the ticket', (_name, shape) => {
    down(shape);
    expect(phaseOf()).toBe(CheckInPhase.Filling);
    expect(statusOf().textContent).toBe(CheckInText.NotCheckedIn);
    endFill();
    expect(phaseOf()).toBe(CheckInPhase.Done);
    expect(statusOf().textContent).toBe(CheckInText.CheckedIn);
    const undo = screen.getByRole('button', { name: CheckInText.Undo });
    expect(undo.hasAttribute('aria-describedby')).toBe(false);
  });

  it('does nothing on the release after its end, and the next click is Undo', () => {
    fullHold();
    expect(phaseOf()).toBe(CheckInPhase.Done);
    pointerClick();
    expect(phaseOf()).toBe(CheckInPhase.Open);
    expect(statusOf().textContent).toBe(CheckInText.NotCheckedIn);
  });

  it.each([
    ['pointerUp', () => fireEvent.pointerUp(buttonOf())],
    ['pointerLeave', () => fireEvent.pointerLeave(buttonOf())],
    ['pointerCancel', () => fireEvent.pointerCancel(buttonOf())],
    [
      'pointerMove off the button',
      () => {
        withElementBelowPointer(() => document.body);
        fireEvent.pointerMove(buttonOf());
      },
    ],
    [
      'pointerMove off the window',
      () => {
        withElementBelowPointer(() => null);
        fireEvent.pointerMove(buttonOf());
      },
    ],
  ])('ends with no check-in on %s', (_name, leave) => {
    down();
    leave();
    expect(phaseOf()).toBe(CheckInPhase.Open);
    endFill();
    expect(phaseOf()).toBe(CheckInPhase.Open);
  });

  it.each(POINTER_INPUTS)(
    'that is a short one of $name does not check in the ticket',
    (input) => {
      send(input);
      expect(phaseOf()).toBe(CheckInPhase.Open);
      endFill();
      expect(phaseOf()).toBe(CheckInPhase.Open);
    },
  );

  it.each(POINTER_INPUTS)(
    'of $name stays checked in after the release, and the next short one is Undo',
    (input) => {
      down(input.down);
      endFill();
      up();
      send({ ...input, down: undefined });
      expect(phaseOf()).toBe(CheckInPhase.Done);
      send(input);
      expect(phaseOf()).toBe(CheckInPhase.Open);
    },
  );

  it.each(TOOL_CLICKS)(
    'that checked in the ticket is undone by $name',
    (input) => {
      fullHold();
      send(input);
      expect(phaseOf()).toBe(CheckInPhase.Open);
    },
  );

  it('continues while the pointer moves on the button or on a part of it', () => {
    down();
    fireEvent.pointerMove(buttonOf());
    withElementBelowPointer(fillOf);
    fireEvent.pointerMove(buttonOf());
    expect(phaseOf()).toBe(CheckInPhase.Filling);
  });

  it.each([
    ['the right button', { ...MOUSE, button: RIGHT_BUTTON }],
    ['Ctrl', { ...MOUSE, ctrlKey: true }],
  ])('does not start with %s', (_name, shape) => {
    down(shape);
    expect(phaseOf()).toBe(CheckInPhase.Open);
  });

  it('opens no menu', () => {
    expect(fireEvent.contextMenu(buttonOf())).toBe(false);
  });

  it('is not complete while the fill has an active transition (I-02)', () => {
    withRunningTransitions(1);
    down();
    endFill();
    expect(phaseOf()).toBe(CheckInPhase.Filling);
  });
});

interface Press {
  readonly name: string;
  readonly press: () => void;
}

const PRESSES: ReadonlyArray<Press> = [
  { name: 'Enter', press: () => keyDown('Enter') },
  { name: 'Space', press: () => keyDown(' ') },
  { name: 'a click with detail 0', press: () => click(KEY_CLICK) },
  {
    name: 'a mouse of a screen reader',
    press: () => {
      down(READER_MOUSE);
      up();
      click();
    },
  },
  ...[VOICEOVER_ON_IOS, ...TOOL_CLICKS].map((input) => ({
    name: input.name,
    press: () => send(input),
  })),
];

describe('a press (index-lab R-12, R-13, R-30, R-34)', () => {
  it.each(PRESSES)(
    '$name starts the fill, and its end checks in the ticket',
    ({ press }) => {
      press();
      expect(phaseOf()).toBe(CheckInPhase.Filling);
      endFill();
      expect(phaseOf()).toBe(CheckInPhase.Done);
      press();
      expect(phaseOf()).toBe(CheckInPhase.Open);
    },
  );

  it.each(PRESSES)(
    'a fill of $name with no end goes back with a second press, a click or Escape, and never checks in',
    ({ press }) => {
      const stops = [press, pointerClick, () => keyDown('Escape')];
      expect(
        stops.map((stop) => {
          press();
          const started = phaseOf();
          stop();
          return [started, phaseOf()];
        }),
      ).toEqual(stops.map(() => [CheckInPhase.Filling, CheckInPhase.Open]));
    },
  );

  it('continues when the pointer leaves or goes up, and when the button loses the focus', () => {
    keyDown('Enter');
    fireEvent.pointerLeave(buttonOf());
    fireEvent.pointerMove(buttonOf());
    fireEvent.pointerUp(buttonOf());
    fireEvent.blur(buttonOf());
    expect(phaseOf()).toBe(CheckInPhase.Filling);
  });

  it.each(['Enter', ' '])(
    'a held "%s" is one press, in the fill and in Done',
    (key) => {
      keyDown(key);
      keyDown(key, true);
      expect(phaseOf()).toBe(CheckInPhase.Filling);
      endFill();
      keyDown(key, true);
      expect(phaseOf()).toBe(CheckInPhase.Done);
    },
  );

  it('stops the click that the browser makes from Enter and Space, and no other key', () => {
    const preventsDefault = (event: Event): boolean =>
      !fireEvent(buttonOf(), event);
    const downOf = (key: string) => createEvent.keyDown(buttonOf(), { key });
    const upOf = (key: string) => createEvent.keyUp(buttonOf(), { key });
    expect(preventsDefault(downOf('Enter'))).toBe(true);
    expect(preventsDefault(downOf(' '))).toBe(true);
    expect(preventsDefault(upOf(' '))).toBe(true);
    expect(preventsDefault(downOf('Tab'))).toBe(false);
    expect(preventsDefault(downOf('Escape'))).toBe(false);
    expect(preventsDefault(upOf('Enter'))).toBe(false);
  });

  it('Escape in Done changes nothing', () => {
    fullHold();
    keyDown('Escape');
    expect(phaseOf()).toBe(CheckInPhase.Done);
  });

  it('waits for the end of the fill with no timer', () => {
    vi.useFakeTimers();
    keyDown('Enter');
    expect(vi.getTimerCount()).toBe(0);
  });
});
