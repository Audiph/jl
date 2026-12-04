import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import sharp from 'sharp';
import { describe, expect, it, vi } from 'vitest';
import {
  CAPTURE_FOLDER,
  CAPTURE_MAX_BYTES,
  CAPTURE_SIDE_PX,
  CaptureSlug,
} from '../capture-limits.ts';
import { ExitCode } from '../exit-code.ts';
import {
  CaptureError,
  type CaptureRequest,
  captureWritten,
  makeCapture,
  outputTooLarge,
  readRequest,
  squareProblem,
  squareTooSmall,
  unknownSlug,
} from '../make-capture.ts';
import { filesIn, temporaryFolder } from './helpers/files.ts';
import { noiseImage, plainImage } from './helpers/images.ts';

const SCRIPT = resolve('scripts/make-capture.ts');
const FOLDER_PREFIX = 'jl-capture-';
const SOURCE_WIDTH = 1_400;
const SOURCE_HEIGHT = 1_100;
const EARLIER_BYTES = 'the earlier capture';
const HALF_WRITTEN = 'half of a capture';
const DISK_FULL = 'ENOSPC: no space left on device';
const SQUARE_LEFT = 100;
const SQUARE_TOP = 50;
const SQUARE_SIZE = 1_000;

const plainSource = async (folder: string): Promise<string> => {
  const path = join(folder, 'source.png');
  await plainImage(SOURCE_WIDTH, SOURCE_HEIGHT).png().toFile(path);
  return path;
};

const noiseSource = async (folder: string): Promise<string> => {
  const path = join(folder, 'noise.png');
  await noiseImage(SOURCE_WIDTH, SOURCE_HEIGHT).png().toFile(path);
  return path;
};

const requestOf = (
  source: string,
  square: Partial<CaptureRequest> = {},
): CaptureRequest => ({
  source,
  slug: CaptureSlug.Ravel,
  left: 0,
  top: 0,
  size: CAPTURE_SIDE_PX,
  ...square,
});

const runIn = (root: string, args: ReadonlyArray<string>) =>
  spawnSync(process.execPath, [SCRIPT, ...args], {
    cwd: root,
    encoding: 'utf8',
  });

describe('make-capture: a good input (work R-13)', () => {
  it('cuts the square, writes a WebP of 960 by 960px under the limit, and leaves no other file', async () => {
    const folder = temporaryFolder(FOLDER_PREFIX);
    const output = join(folder, 'captures');
    const outcome = await makeCapture(
      requestOf(await plainSource(folder), {
        left: SQUARE_LEFT,
        top: SQUARE_TOP,
        size: SQUARE_SIZE,
      }),
      output,
    );
    const path = join(output, 'ravel.webp');
    expect(outcome).toEqual({ path, bytes: readFileSync(path).length });
    const metadata = await sharp(path).metadata();
    expect([metadata.format, metadata.width, metadata.height]).toEqual([
      'webp',
      CAPTURE_SIDE_PX,
      CAPTURE_SIDE_PX,
    ]);
    expect(readFileSync(path).length).toBeLessThanOrEqual(CAPTURE_MAX_BYTES);
    expect(filesIn(output)).toEqual([path]);
  });

  it('writes no metadata of the source into the capture', async () => {
    const folder = temporaryFolder(FOLDER_PREFIX);
    const source = join(folder, 'with-exif.png');
    await plainImage(SOURCE_WIDTH, SOURCE_HEIGHT)
      .withExif({ IFD0: { Copyright: 'Jeff', Software: 'a camera' } })
      .png()
      .toFile(source);
    await makeCapture(requestOf(source), folder);
    const metadata = await sharp(join(folder, 'ravel.webp')).metadata();
    expect(metadata.exif).toBeUndefined();
  });

  it('runs from the command line into src/content/captures, and prints the file and its bytes', async () => {
    const root = temporaryFolder(FOLDER_PREFIX);
    const run = runIn(root, [
      await plainSource(root),
      'continue',
      '0',
      '0',
      '1000',
    ]);
    expect(run.status).toBe(ExitCode.Success);
    expect(run.stdout).toContain(join(CAPTURE_FOLDER, 'continue.webp'));
    expect(run.stdout).toMatch(/960 by 960px, [\d,]+ bytes/);
    expect(filesIn(join(root, CAPTURE_FOLDER))).toEqual([
      join(root, CAPTURE_FOLDER, 'continue.webp'),
    ]);
  });
});

describe('make-capture refuses a bad input and writes no file (work R-13)', () => {
  it.each([
    [{ left: SOURCE_WIDTH - CAPTURE_SIDE_PX + 1 }, CaptureError.OutsideSource],
    [{ top: SOURCE_HEIGHT - CAPTURE_SIDE_PX + 1 }, CaptureError.OutsideSource],
    [{ size: SOURCE_HEIGHT + 1 }, CaptureError.OutsideSource],
    [{ size: CAPTURE_SIDE_PX - 1 }, squareTooSmall(CAPTURE_SIDE_PX - 1)],
  ])('a square %o stops with "%s"', async (square, problem) => {
    const folder = temporaryFolder(FOLDER_PREFIX);
    const source = await plainSource(folder);
    const output = join(folder, 'captures');
    expect(await makeCapture(requestOf(source, square), output)).toEqual({
      problem,
    });
    expect(filesIn(folder)).toEqual([source]);
  });

  it('a square that fits the source exactly at its far corner is written', async () => {
    const folder = temporaryFolder(FOLDER_PREFIX);
    const outcome = await makeCapture(
      requestOf(await plainSource(folder), {
        left: SOURCE_WIDTH - SOURCE_HEIGHT,
        size: SOURCE_HEIGHT,
      }),
      folder,
    );
    expect(outcome).toEqual(
      expect.objectContaining({ bytes: expect.any(Number) }),
    );
  });

  it('an output over 150,000 bytes stops, removes its temporary file, and leaves the earlier capture as it was', async () => {
    const folder = temporaryFolder(FOLDER_PREFIX);
    const source = await noiseSource(folder);
    const earlier = join(folder, 'ravel.webp');
    writeFileSync(earlier, EARLIER_BYTES);
    const outcome = await makeCapture(requestOf(source), folder);
    expect(outcome).toEqual({
      problem: expect.stringMatching(
        /^the output is \d+ bytes, more than 150000$/,
      ),
    });
    expect(filesIn(folder)).toEqual([source, earlier].toSorted());
    expect(readFileSync(earlier, 'utf8')).toBe(EARLIER_BYTES);
  });

  it('a refused square leaves the earlier capture of the slug with the same bytes', async () => {
    const folder = temporaryFolder(FOLDER_PREFIX);
    const earlier = join(folder, 'ravel.webp');
    writeFileSync(earlier, EARLIER_BYTES);
    await makeCapture(
      requestOf(await plainSource(folder), { size: CAPTURE_SIDE_PX - 1 }),
      folder,
    );
    expect(readFileSync(earlier, 'utf8')).toBe(EARLIER_BYTES);
  });

  it('a write that stops partway removes its temporary file, and leaves the earlier capture as it was', async () => {
    const folder = temporaryFolder(FOLDER_PREFIX);
    const source = await plainSource(folder);
    const earlier = join(folder, 'ravel.webp');
    writeFileSync(earlier, EARLIER_BYTES);
    vi.spyOn(sharp.prototype, 'toFile').mockImplementation((path: unknown) => {
      writeFileSync(String(path), HALF_WRITTEN);
      return Promise.reject(new Error(DISK_FULL));
    });
    await expect(makeCapture(requestOf(source), folder)).rejects.toThrow(
      DISK_FULL,
    );
    expect(filesIn(folder)).toEqual([source, earlier].toSorted());
    expect(readFileSync(earlier, 'utf8')).toBe(EARLIER_BYTES);
  });

  it('a source with no width or height in its metadata stops before any write', () => {
    expect(squareProblem(requestOf('shot.png'), {})).toBe(
      CaptureError.NoDimensions,
    );
    expect(
      squareProblem(requestOf('shot.png'), {
        width: CAPTURE_SIDE_PX,
        height: CAPTURE_SIDE_PX,
      }),
    ).toBeNull();
  });

  it('the message of a written capture names the file, its side and its bytes', () => {
    expect(captureWritten('src/content/captures/ravel.webp', 34_560)).toBe(
      'Wrote src/content/captures/ravel.webp: 960 by 960px, 34,560 bytes',
    );
  });

  it('the message of an output over the limit names the bytes and the limit', () => {
    expect(outputTooLarge(CAPTURE_MAX_BYTES + 1)).toBe(
      'the output is 150001 bytes, more than 150000',
    );
  });
});

describe('make-capture reads its arguments (work R-13)', () => {
  it('reads a source, a slug and three whole numbers', () => {
    expect(
      readRequest(['shot.png', 'marys-land-farm', '12', '0', '1024']),
    ).toEqual({
      source: 'shot.png',
      slug: CaptureSlug.MarysLandFarm,
      left: 12,
      top: 0,
      size: 1024,
    });
  });

  it.each([
    [['shot.png', 'ravel', '0', '0'], CaptureError.Usage],
    [['shot.png', 'ravel', '0', '0', '960', 'extra'], CaptureError.Usage],
    [['shot.png', 'nudgyt', '0', '0', '960'], unknownSlug('nudgyt')],
    [['shot.png', 'Ravel', '0', '0', '960'], unknownSlug('Ravel')],
    [['shot.png', 'ravel', '-1', '0', '960'], CaptureError.NotWholeNumber],
    [['shot.png', 'ravel', '0', '1.5', '960'], CaptureError.NotWholeNumber],
    [['shot.png', 'ravel', '0', '0', 'big'], CaptureError.NotWholeNumber],
  ])('%j is refused', (args, problem) => {
    expect(readRequest(args)).toEqual({ problem });
  });

  it('names the three slugs when the slug is not one of them', () => {
    expect(unknownSlug('nudgyt')).toBe(
      'nudgyt is not a study slug: continue, marys-land-farm, ravel',
    );
  });

  it('a refusal on the command line exits 1, prints the problem, and writes no file', async () => {
    const root = temporaryFolder(FOLDER_PREFIX);
    const source = await plainSource(root);
    const run = runIn(root, [source, 'nudgyt', '0', '0', '960']);
    expect(run.status).toBe(ExitCode.Failure);
    expect(run.stderr).toContain(unknownSlug('nudgyt'));
    expect(filesIn(root)).toEqual([source]);
  });

  it('a source that cannot be read exits 1 with the error of sharp, and writes no file', () => {
    const root = temporaryFolder(FOLDER_PREFIX);
    const run = runIn(root, [
      join(root, 'missing.png'),
      'ravel',
      '0',
      '0',
      '960',
    ]);
    expect(run.status).toBe(ExitCode.Failure);
    expect(run.stderr).toMatch(/missing\.png/);
    expect(filesIn(root)).toEqual([]);
  });
});
