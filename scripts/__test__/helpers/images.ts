import { randomBytes } from 'node:crypto';
import { statSync } from 'node:fs';
import sharp, { type Sharp } from 'sharp';
import {
  CAPTURE_FORMAT,
  CAPTURE_MAX_BYTES,
  CAPTURE_SIDE_PX,
} from '../../capture-limits.ts';

const CHANNELS = 3;
const PAPER = { r: 249, g: 250, b: 252 };

export const plainImage = (width: number, height: number): Sharp =>
  sharp({ create: { width, height, channels: CHANNELS, background: PAPER } });

export const noiseImage = (width: number, height: number): Sharp =>
  sharp(randomBytes(width * height * CHANNELS), {
    raw: { width, height, channels: CHANNELS },
  });

export const squareImage = (side: number = CAPTURE_SIDE_PX): Sharp =>
  plainImage(side, side);

export const LOSSLESS = { lossless: true };

export const LimitProblem = {
  NotWebp: 'is not a WebP file',
  NotSquare: 'is not 960 by 960px',
  TooLarge: 'is more than 150,000 bytes',
} as const;
export type LimitProblem = (typeof LimitProblem)[keyof typeof LimitProblem];

export const limitProblems = async (
  path: string,
): Promise<ReadonlyArray<LimitProblem>> => {
  const { format, width, height } = await sharp(path).metadata();
  return [
    format === CAPTURE_FORMAT ? [] : [LimitProblem.NotWebp],
    width === CAPTURE_SIDE_PX && height === CAPTURE_SIDE_PX
      ? []
      : [LimitProblem.NotSquare],
    statSync(path).size <= CAPTURE_MAX_BYTES ? [] : [LimitProblem.TooLarge],
  ].flat();
};
