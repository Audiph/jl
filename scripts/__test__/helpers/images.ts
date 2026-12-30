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
const CELLS_UNDER_THE_LIMIT = 48;
const CELLS_BETWEEN_THE_LIMITS = 64;

export const EARLIER_CAPTURE_MAX_BYTES = 150_000;

export const plainImage = (width: number, height: number): Sharp =>
  sharp({ create: { width, height, channels: CHANNELS, background: PAPER } });

export const noiseImage = (width: number, height: number): Sharp =>
  sharp(randomBytes(width * height * CHANNELS), {
    raw: { width, height, channels: CHANNELS },
  });

const coarseNoiseSquare = (cells: number): Sharp =>
  sharp(randomBytes(cells * cells * CHANNELS), {
    raw: { width: cells, height: cells, channels: CHANNELS },
  }).resize(CAPTURE_SIDE_PX, CAPTURE_SIDE_PX, { kernel: sharp.kernel.nearest });

export const noiseUnderTheLimit = (): Sharp =>
  coarseNoiseSquare(CELLS_UNDER_THE_LIMIT);

export const noiseBetweenTheLimits = (): Sharp =>
  coarseNoiseSquare(CELLS_BETWEEN_THE_LIMITS);

export const squareImage = (side: number = CAPTURE_SIDE_PX): Sharp =>
  plainImage(side, side);

export const LOSSLESS = { lossless: true };

export const LimitProblem = {
  NotWebp: 'is not a WebP file',
  NotSquare: 'is not a square of its side',
  TooLarge: 'is more than its limit of bytes',
} as const;
export type LimitProblem = (typeof LimitProblem)[keyof typeof LimitProblem];

export interface ImageLimits {
  readonly side: number;
  readonly maxBytes: number;
}

const CAPTURE_LIMITS: ImageLimits = {
  side: CAPTURE_SIDE_PX,
  maxBytes: CAPTURE_MAX_BYTES,
};

export const limitProblems = async (
  path: string,
  { side, maxBytes }: ImageLimits = CAPTURE_LIMITS,
): Promise<ReadonlyArray<LimitProblem>> => {
  const { format, width, height } = await sharp(path).metadata();
  return [
    format === CAPTURE_FORMAT ? [] : [LimitProblem.NotWebp],
    width === side && height === side ? [] : [LimitProblem.NotSquare],
    statSync(path).size <= maxBytes ? [] : [LimitProblem.TooLarge],
  ].flat();
};
