import { mkdirSync, renameSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import {
  CAPTURE_SIDE_PX,
  captureFileName,
  folderOf,
  ImageName,
  maxBytesOf,
  sideOf,
  webpQualityOf,
} from './capture-limits.ts';
import { formatCount } from '../src/format.ts';
import { ExitCode } from './exit-code.ts';
import { messageOf } from './report.ts';

const WHOLE_NUMBER = /^\d+$/;
const TEMPORARY_SUFFIX = '.part';
const FIRST_SCRIPT_ARGUMENT = 2;

const Argument = {
  Source: 0,
  Name: 1,
  Left: 2,
  Top: 3,
  Size: 4,
} as const;

const ARGUMENT_COUNT = Object.keys(Argument).length;

export const CaptureError = {
  Usage:
    'Usage: node scripts/make-capture.ts <source> <name> <left> <top> <size>',
  NotWholeNumber: 'left, top and size must be whole numbers of pixels',
  OutsideSource: 'the square is not fully in the source',
  NoDimensions: 'sharp gives no width or height for the source',
} as const;
export type CaptureError = (typeof CaptureError)[keyof typeof CaptureError];

export const unknownName = (name: string): string =>
  `${name} is not a study slug or the portrait: ${Object.values(ImageName).join(', ')}`;

export const squareTooSmall = (size: number): string =>
  `the square is ${size}px, less than ${CAPTURE_SIDE_PX}px`;

export const outputTooLarge = (bytes: number, limit: number): string =>
  `the output is ${bytes} bytes, more than ${limit}`;

export const captureWritten = ({ path, side, bytes }: WrittenCapture): string =>
  `Wrote ${path}: ${side} by ${side}px, ${formatCount(bytes)} bytes`;

export interface CaptureRequest {
  readonly source: string;
  readonly name: ImageName;
  readonly left: number;
  readonly top: number;
  readonly size: number;
}

export interface CaptureProblem {
  readonly problem: string;
}

export interface SourceSize {
  readonly width?: number;
  readonly height?: number;
}

export interface WrittenCapture {
  readonly path: string;
  readonly side: number;
  readonly bytes: number;
}

const NAMES: ReadonlyArray<string> = Object.values(ImageName);

const isName = (value: string): value is ImageName => NAMES.includes(value);

const wholeNumber = (text: string | undefined): number | null =>
  text !== undefined && WHOLE_NUMBER.test(text) ? Number(text) : null;

export const readRequest = (
  args: ReadonlyArray<string>,
): CaptureRequest | CaptureProblem => {
  const source = args[Argument.Source];
  const name = args[Argument.Name];
  if (args.length !== ARGUMENT_COUNT || source === undefined)
    return { problem: CaptureError.Usage };
  if (name === undefined || !isName(name))
    return { problem: unknownName(String(name)) };
  const left = wholeNumber(args[Argument.Left]);
  const top = wholeNumber(args[Argument.Top]);
  const size = wholeNumber(args[Argument.Size]);
  if (left === null || top === null || size === null)
    return { problem: CaptureError.NotWholeNumber };
  return { source, name, left, top, size };
};

export const squareProblem = (
  request: CaptureRequest,
  { width, height }: SourceSize,
): string | null => {
  if (request.size < CAPTURE_SIDE_PX) return squareTooSmall(request.size);
  if (width === undefined || height === undefined)
    return CaptureError.NoDimensions;
  if (
    request.left + request.size > width ||
    request.top + request.size > height
  )
    return CaptureError.OutsideSource;
  return null;
};

const writeSquare = async (
  request: CaptureRequest,
  path: string,
): Promise<number> => {
  const side = sideOf(request.name);
  const { size } = await sharp(request.source)
    .extract({
      left: request.left,
      top: request.top,
      width: request.size,
      height: request.size,
    })
    .resize(side, side)
    .webp({ quality: webpQualityOf(request.name) })
    .toFile(path);
  return size;
};

export const makeCapture = async (
  request: CaptureRequest,
  folder: string,
): Promise<WrittenCapture | CaptureProblem> => {
  const problem = squareProblem(
    request,
    await sharp(request.source).metadata(),
  );
  if (problem !== null) return { problem };
  mkdirSync(folder, { recursive: true });
  const path = join(folder, captureFileName(request.name));
  const temporary = `${path}${TEMPORARY_SUFFIX}`;
  const bytes = await writeSquare(request, temporary).catch(
    (error: unknown) => {
      rmSync(temporary, { force: true });
      throw error;
    },
  );
  const limit = maxBytesOf(request.name);
  if (bytes > limit) {
    rmSync(temporary);
    return { problem: outputTooLarge(bytes, limit) };
  }
  renameSync(temporary, path);
  return { path, side: sideOf(request.name), bytes };
};

const main = async (): Promise<ExitCode> => {
  const request = readRequest(process.argv.slice(FIRST_SCRIPT_ARGUMENT));
  if ('problem' in request) {
    console.error(request.problem);
    return ExitCode.Failure;
  }
  try {
    const outcome = await makeCapture(request, folderOf(request.name));
    if ('problem' in outcome) {
      console.error(outcome.problem);
      return ExitCode.Failure;
    }
    console.log(captureWritten(outcome));
    return ExitCode.Success;
  } catch (error) {
    console.error(messageOf(error));
    return ExitCode.Failure;
  }
};

if (import.meta.main) process.exit(await main());
