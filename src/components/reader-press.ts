import { PointerType } from './pointer-type';

export interface PointerShape {
  readonly width: number;
  readonly height: number;
  readonly pressure: number;
  readonly buttons: number;
  readonly pointerType: string;
}

const ONE_PIXEL = 1;

export const isReaderPress = ({
  width,
  height,
  pressure,
  buttons,
  pointerType,
}: PointerShape): boolean =>
  (width < ONE_PIXEL && height < ONE_PIXEL) ||
  (pointerType === PointerType.Mouse &&
    width === ONE_PIXEL &&
    height === ONE_PIXEL &&
    pressure === 0 &&
    buttons === 0);
