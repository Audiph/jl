import { PointerType } from './pointer-type';

export interface PointerShape {
  readonly width: number;
  readonly height: number;
  readonly pressure: number;
  readonly buttons: number;
  readonly pointerType: string;
}

export interface ClickSigns {
  readonly detail: number;
  readonly buttons: number;
  readonly pointerType?: string;
}

const ONE_PIXEL = 1;
const NO_POINTER = '';
const MAIN_BUTTON_DOWN = 1;

export const isReaderPress = ({
  width,
  height,
  pressure,
  buttons,
  pointerType,
}: PointerShape): boolean =>
  (width < ONE_PIXEL &&
    height < ONE_PIXEL &&
    !(pointerType === PointerType.Touch && pressure > 0)) ||
  (pointerType === PointerType.Mouse &&
    width === ONE_PIXEL &&
    height === ONE_PIXEL &&
    pressure === 0 &&
    buttons === 0);

export const isToolClick = ({
  detail,
  buttons,
  pointerType,
}: ClickSigns): boolean =>
  detail === 0 ||
  pointerType === NO_POINTER ||
  (buttons & MAIN_BUTTON_DOWN) === MAIN_BUTTON_DOWN;
