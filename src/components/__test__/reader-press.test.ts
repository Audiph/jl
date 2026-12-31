import { describe, expect, it } from 'vitest';
import { PointerType } from '../pointer-type';
import { isReaderPress, type PointerShape } from '../reader-press';

const BELOW_ONE_PIXEL = 0.5;
const TWO_PIXELS = 2;

const MOUSE_CLICK: PointerShape = {
  width: 1,
  height: 1,
  pressure: 0.5,
  buttons: 1,
  pointerType: PointerType.Mouse,
};
const FINGER: PointerShape = {
  width: 42,
  height: 42,
  pressure: 0,
  buttons: 1,
  pointerType: PointerType.Touch,
};

describe('isReaderPress (index-lab R-12)', () => {
  it.each([
    [
      'a pointer smaller than one pixel, as VoiceOver on iOS sends',
      { ...FINGER, width: BELOW_ONE_PIXEL, height: BELOW_ONE_PIXEL },
    ],
    [
      'a mouse of 1 by 1 with no pressure and no button',
      { ...MOUSE_CLICK, pressure: 0, buttons: 0 },
    ],
  ])('finds %s', (_name, shape) => {
    expect(isReaderPress(shape)).toBe(true);
  });

  it.each([
    ['a mouse', MOUSE_CLICK],
    ['a finger', FINGER],
    ['a mouse with a button and no pressure', { ...MOUSE_CLICK, pressure: 0 }],
    ['a mouse with pressure and no button', { ...MOUSE_CLICK, buttons: 0 }],
    [
      'a finger of 1 by 1 with no pressure and no button',
      {
        ...MOUSE_CLICK,
        pressure: 0,
        buttons: 0,
        pointerType: PointerType.Touch,
      },
    ],
    [
      'a mouse 2 pixels wide with no pressure and no button',
      { ...MOUSE_CLICK, width: TWO_PIXELS, pressure: 0, buttons: 0 },
    ],
    [
      'a mouse 2 pixels high with no pressure and no button',
      { ...MOUSE_CLICK, height: TWO_PIXELS, pressure: 0, buttons: 0 },
    ],
    [
      'a finger with only its width below 1',
      { ...FINGER, width: BELOW_ONE_PIXEL },
    ],
    [
      'a finger with only its height below 1',
      { ...FINGER, height: BELOW_ONE_PIXEL },
    ],
  ])('does not find %s', (_name, shape) => {
    expect(isReaderPress(shape)).toBe(false);
  });
});
