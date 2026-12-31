'use client';

import {
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  type TransitionEvent,
  useId,
  useState,
} from 'react';
import type { CheckInText } from '../copy';
import {
  CheckInPhase,
  type CheckInView,
  clicked,
  escaped,
  filled,
  FIRST_CHECK_IN,
  isHeld,
  pointedDown,
  pressed,
  released,
} from './check-in-steps';
import { CHECK_PATH } from './copy-icons';
import { HIT_AREA } from './hit-area';
import { LAB_CARD } from './lab-card';
import { isReaderPress, isToolClick } from './reader-press';

enum HoldKey {
  Enter = 'Enter',
  Space = ' ',
  Escape = 'Escape',
}

interface CheckInProps {
  readonly visit: CheckInText;
  readonly details: CheckInText;
  readonly openLine: CheckInText;
  readonly doneLine: CheckInText;
  readonly holdLabel: CheckInText;
  readonly undoLabel: CheckInText;
  readonly description: CheckInText;
  readonly children: ReactNode;
}

const MAIN_BUTTON = 0;
const FACE_LAYER =
  'absolute inset-0 grid place-items-center rounded-4xl whitespace-nowrap';

const isOffButton = (event: PointerEvent<HTMLButtonElement>): boolean =>
  !event.currentTarget.contains(
    document.elementFromPoint(event.clientX, event.clientY),
  );

const preventMenu = (event: MouseEvent): void => event.preventDefault();

const preventClickOfSpace = (event: KeyboardEvent): void => {
  if (event.key === HoldKey.Space) event.preventDefault();
};

export const CheckIn = ({
  visit,
  details,
  openLine,
  doneLine,
  holdLabel,
  undoLabel,
  description,
  children,
}: CheckInProps) => {
  const descriptionId = useId();
  const [view, setView] = useState<CheckInView>(FIRST_CHECK_IN);
  const isDone = view.phase === CheckInPhase.Done;

  const startHold = (event: PointerEvent<HTMLButtonElement>) =>
    setView(
      pointedDown({
        isReader: isReaderPress(event),
        isMainButton: event.button === MAIN_BUTTON && !event.ctrlKey,
      }),
    );
  const endHold = () => setView(released);
  const endHoldOffButton = (event: PointerEvent<HTMLButtonElement>) => {
    if (isHeld(view) && isOffButton(event)) endHold();
  };
  const click = (event: MouseEvent) =>
    setView(clicked(isToolClick(event.nativeEvent)));
  const pressKey = (event: KeyboardEvent) => {
    if (event.key === HoldKey.Escape) setView(escaped);
    if (event.key !== HoldKey.Enter && event.key !== HoldKey.Space) return;
    event.preventDefault();
    if (!event.repeat) setView(pressed);
  };
  const endFill = (event: TransitionEvent<HTMLSpanElement>) => {
    if (event.currentTarget.getAnimations().length === 0) setView(filled);
  };

  return (
    <div
      data-phase={view.phase}
      className={`lab-ticket flex flex-wrap items-center gap-4 ${LAB_CARD}`}
    >
      {children}
      <div className="min-w-0 flex-1">
        <p className="font-medium text-foreground">{visit}</p>
        <p>{details}</p>
        <div className="grid">
          <p role="status" className="col-start-1 row-start-1">
            {isDone ? doneLine : openLine}
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              className="lab-check ml-1.5 inline-block size-3.5"
            >
              <path d={CHECK_PATH} />
            </svg>
          </p>
          <span
            aria-hidden="true"
            className="invisible col-start-1 row-start-1"
          >
            {doneLine}
            <span className="ml-1.5 inline-block size-3.5" />
          </span>
        </div>
      </div>
      <button
        type="button"
        aria-describedby={isDone ? undefined : descriptionId}
        onPointerDown={startHold}
        onPointerMove={endHoldOffButton}
        onPointerUp={endHold}
        onPointerLeave={endHold}
        onPointerCancel={endHold}
        onClick={click}
        onKeyDown={pressKey}
        onKeyUp={preventClickOfSpace}
        onContextMenu={preventMenu}
        className={`lab-hold relative h-9 w-full rounded-4xl font-medium select-none ${HIT_AREA}`}
      >
        <span className="lab-hold-face absolute inset-0">
          <span
            className={`border border-input bg-background text-foreground ${FACE_LAYER}`}
          >
            {isDone ? undoLabel : holdLabel}
          </span>
          <span
            aria-hidden="true"
            onTransitionEnd={endFill}
            className={`lab-fill ${FACE_LAYER}`}
          >
            {holdLabel}
          </span>
        </span>
      </button>
      <span id={descriptionId} className="hidden">
        {description}
      </span>
    </div>
  );
};
