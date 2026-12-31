import { describe, expect, it } from 'vitest';
import {
  FINGER,
  FINGER_WITH_NO_SIZE,
  MOUSE,
  MOUSE_CLICK,
  POINTER_INPUTS,
  POINTERLESS_CLICK,
  READER_MOUSE,
  TOOL_CLICKS,
  VOICEOVER_FINGER,
  VOICEOVER_ON_IOS,
} from '../../__test__/helpers/inputs';
import { PointerType } from '../pointer-type';
import { type ClickSigns, isReaderPress, isToolClick } from '../reader-press';

const BELOW_ONE_PIXEL = 0.5;
const TWO_PIXELS = 2;
const MAIN_BUTTON_MASK = 1;
const RIGHT_BUTTON_MASK = 2;
const MAIN_AND_RIGHT_MASK = 3;

const CLICK_WITH_NO_TYPE: ClickSigns = { detail: 1, buttons: 0 };

describe('isReaderPress (index-lab R-12, R-36)', () => {
  it.each([
    ['the finger of VoiceOver on iOS', VOICEOVER_FINGER],
    [
      'a finger with no contact size and no pressure',
      { ...FINGER_WITH_NO_SIZE, pressure: 0 },
    ],
    [
      'a mouse smaller than one pixel, with pressure',
      { ...MOUSE, width: BELOW_ONE_PIXEL, height: BELOW_ONE_PIXEL },
    ],
    [
      'a pen smaller than one pixel, with pressure',
      {
        ...MOUSE,
        width: BELOW_ONE_PIXEL,
        height: BELOW_ONE_PIXEL,
        pointerType: PointerType.Pen,
      },
    ],
    ['a mouse of 1 by 1 with no pressure and no button', READER_MOUSE],
  ])('finds %s', (_name, shape) => {
    expect(isReaderPress(shape)).toBe(true);
  });

  it.each([
    ['a mouse', MOUSE],
    ['a finger', FINGER],
    ['a finger with no contact size and with pressure', FINGER_WITH_NO_SIZE],
    [
      'a finger smaller than one pixel with pressure',
      { ...VOICEOVER_FINGER, pressure: BELOW_ONE_PIXEL },
    ],
    ['a mouse with a button and no pressure', { ...MOUSE, pressure: 0 }],
    ['a mouse with pressure and no button', { ...MOUSE, buttons: 0 }],
    [
      'a finger of 1 by 1 with no pressure and no button',
      { ...READER_MOUSE, pointerType: PointerType.Touch },
    ],
    [
      'a mouse 2 pixels wide with no pressure and no button',
      { ...READER_MOUSE, width: TWO_PIXELS },
    ],
    [
      'a mouse 2 pixels high with no pressure and no button',
      { ...READER_MOUSE, height: TWO_PIXELS },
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

describe('isToolClick (index-lab R-12)', () => {
  it.each([
    ['detail 0', { ...MOUSE_CLICK, detail: 0 }],
    ['an empty pointer type', POINTERLESS_CLICK],
    ['the main button down', { ...MOUSE_CLICK, buttons: MAIN_BUTTON_MASK }],
    [
      'the main button and the right one down',
      { ...MOUSE_CLICK, buttons: MAIN_AND_RIGHT_MASK },
    ],
    ['detail 0 and no pointer type', { ...CLICK_WITH_NO_TYPE, detail: 0 }],
    [
      'the main button down and no pointer type',
      { ...CLICK_WITH_NO_TYPE, buttons: MAIN_BUTTON_MASK },
    ],
  ])('finds a click with %s', (_name, click) => {
    expect(isToolClick(click)).toBe(true);
  });

  it.each([
    ['of a mouse', MOUSE_CLICK],
    [
      'with only the right button down',
      { ...MOUSE_CLICK, buttons: RIGHT_BUTTON_MASK },
    ],
    ['with no pointer type and no other sign', CLICK_WITH_NO_TYPE],
  ])('does not find a click %s', (_name, click) => {
    expect(isToolClick(click)).toBe(false);
  });
});

describe('the measured fields (index-lab R-12)', () => {
  it('find VoiceOver on iOS from its pointerdown only', () => {
    const { down, click } = VOICEOVER_ON_IOS;
    expect(isReaderPress(down)).toBe(true);
    expect(isToolClick(click)).toBe(false);
  });

  it.each(TOOL_CLICKS)('find $name from its click only', ({ down, click }) => {
    expect(down !== undefined && isReaderPress(down)).toBe(false);
    expect(isToolClick(click)).toBe(true);
  });

  it.each(POINTER_INPUTS)('find no tool in $name', ({ down, click }) => {
    expect(isReaderPress(down)).toBe(false);
    expect(isToolClick(click)).toBe(false);
  });
});
