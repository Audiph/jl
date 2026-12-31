import { PointerType } from '../../components/pointer-type';
import type { ClickSigns, PointerShape } from '../../components/reader-press';

export interface MeasuredInput {
  readonly name: string;
  readonly down: PointerShape | undefined;
  readonly click: ClickSigns;
}

export interface PointerInput extends MeasuredInput {
  readonly down: PointerShape;
}

export const MOUSE: PointerShape = {
  width: 1,
  height: 1,
  pressure: 0.5,
  buttons: 1,
  pointerType: PointerType.Mouse,
};
export const READER_MOUSE: PointerShape = {
  ...MOUSE,
  pressure: 0,
  buttons: 0,
};
export const FINGER: PointerShape = {
  width: 52,
  height: 76,
  pressure: 0,
  buttons: 1,
  pointerType: PointerType.Touch,
};
export const VOICEOVER_FINGER: PointerShape = {
  ...FINGER,
  width: 0.333,
  height: 0.333,
};
export const FINGER_WITH_NO_SIZE: PointerShape = {
  ...FINGER,
  width: 0,
  height: 0,
  pressure: 1,
};

export const MOUSE_CLICK: ClickSigns = {
  detail: 1,
  buttons: 0,
  pointerType: PointerType.Mouse,
};
export const FINGER_CLICK: ClickSigns = {
  ...MOUSE_CLICK,
  pointerType: PointerType.Touch,
};
export const POINTERLESS_CLICK: ClickSigns = {
  ...MOUSE_CLICK,
  pointerType: PointerType.None,
};

export const MOUSE_OF_A_SCREEN_READER: PointerInput = {
  name: 'a mouse of a screen reader',
  down: READER_MOUSE,
  click: MOUSE_CLICK,
};

export const VOICEOVER_ON_IOS: PointerInput = {
  name: 'VoiceOver on iOS',
  down: VOICEOVER_FINGER,
  click: MOUSE_CLICK,
};

export const TOOL_CLICKS: ReadonlyArray<MeasuredInput> = [
  {
    name: 'the press action of macOS in Chromium',
    down: { ...MOUSE, pressure: 0 },
    click: { ...MOUSE_CLICK, buttons: 1 },
  },
  {
    name: 'the press action of macOS in Firefox',
    down: undefined,
    click: POINTERLESS_CLICK,
  },
  {
    name: 'Enter, where the page does not stop its click',
    down: undefined,
    click: { ...POINTERLESS_CLICK, detail: 0 },
  },
];

export const POINTER_INPUTS: ReadonlyArray<PointerInput> = [
  {
    name: 'a mouse, and the press action of macOS in WebKit',
    down: MOUSE,
    click: MOUSE_CLICK,
  },
  {
    name: 'the second click of a mouse',
    down: MOUSE,
    click: { ...MOUSE_CLICK, detail: 2 },
  },
  {
    name: 'an emulated finger',
    down: { ...FINGER, pressure: 1 },
    click: FINGER_CLICK,
  },
  { name: 'a finger in Safari on iOS', down: FINGER, click: MOUSE_CLICK },
  {
    name: 'a finger with no contact size (R-36)',
    down: FINGER_WITH_NO_SIZE,
    click: FINGER_CLICK,
  },
];
