import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import sharp, { type Sharp } from 'sharp';
import { describe, expect, it, vi } from 'vitest';
import {
  CAPTURE_FOLDER,
  CAPTURE_MAX_BYTES,
  CAPTURE_SIDE_PX,
  CAPTURE_SMALL_MAX_BYTES,
  CAPTURE_SMALL_SIDE_PX,
  captureFileName,
  CaptureSlug,
  folderOf,
  ImageName,
  maxBytesOf,
  PORTRAIT_FOLDER,
  PORTRAIT_PATH,
  PORTRAIT_SMALL_MAX_BYTES,
  PORTRAIT_SMALL_PATH,
  PORTRAIT_SMALL_SIDE_PX,
  sideOf,
  SmallCapture,
  webpQualityOf,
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
  unknownName,
} from '../make-capture.ts';
import { filesIn, temporaryFolder } from './helpers/files.ts';
import {
  EARLIER_CAPTURE_MAX_BYTES,
  noiseBetweenTheLimits,
  noiseImage,
  noiseUnderTheLimit,
  plainImage,
} from './helpers/images.ts';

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
const QUALITY_OF_A_STUDY_CAPTURE = 50;
const QUALITY_OF_THE_PORTRAIT = 80;

const pngSource = async (
  folder: string,
  name: string,
  image: Sharp,
): Promise<string> => {
  const path = join(folder, name);
  await image.png().toFile(path);
  return path;
};

const plainSource = (folder: string): Promise<string> =>
  pngSource(folder, 'source.png', plainImage(SOURCE_WIDTH, SOURCE_HEIGHT));

const noiseSource = (folder: string): Promise<string> =>
  pngSource(folder, 'noise.png', noiseImage(SOURCE_WIDTH, SOURCE_HEIGHT));

const writtenCapture = async (
  request: CaptureRequest,
  folder: string,
): Promise<Buffer> => {
  const path = join(folder, captureFileName(request.name));
  expect(await makeCapture(request, folder)).toEqual({
    path,
    side: CAPTURE_SIDE_PX,
    bytes: expect.any(Number),
  });
  return readFileSync(path);
};

const encodedAt = (source: string, quality: number): Promise<Buffer> =>
  sharp(source)
    .extract({
      left: 0,
      top: 0,
      width: CAPTURE_SIDE_PX,
      height: CAPTURE_SIDE_PX,
    })
    .resize(CAPTURE_SIDE_PX, CAPTURE_SIDE_PX)
    .webp({ quality })
    .toBuffer();

const requestOf = (
  source: string,
  square: Partial<CaptureRequest> = {},
): CaptureRequest => ({
  source,
  name: CaptureSlug.Ravel,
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
    expect(outcome).toEqual({
      path,
      side: CAPTURE_SIDE_PX,
      bytes: readFileSync(path).length,
    });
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

  it('an output over 65,000 bytes stops, removes its temporary file, and leaves the earlier capture as it was', async () => {
    const folder = temporaryFolder(FOLDER_PREFIX);
    const source = await noiseSource(folder);
    const earlier = join(folder, 'ravel.webp');
    writeFileSync(earlier, EARLIER_BYTES);
    const outcome = await makeCapture(requestOf(source), folder);
    expect(outcome).toEqual({
      problem: expect.stringMatching(
        /^the output is \d+ bytes, more than 65000$/,
      ),
    });
    expect(filesIn(folder)).toEqual([source, earlier].toSorted());
    expect(readFileSync(earlier, 'utf8')).toBe(EARLIER_BYTES);
  });

  it('an output over 65,000 bytes and under the earlier limit of 150,000 is refused, and the earlier capture stays as it was (captures R-05)', async () => {
    const folder = temporaryFolder(FOLDER_PREFIX);
    const source = await pngSource(
      folder,
      'between.png',
      noiseBetweenTheLimits(),
    );
    const bytes = (await encodedAt(source, QUALITY_OF_A_STUDY_CAPTURE)).length;
    expect(bytes).toBeGreaterThan(CAPTURE_MAX_BYTES);
    expect(bytes).toBeLessThan(EARLIER_CAPTURE_MAX_BYTES);
    const earlier = join(folder, 'ravel.webp');
    writeFileSync(earlier, EARLIER_BYTES);
    expect(await makeCapture(requestOf(source), folder)).toEqual({
      problem: outputTooLarge(bytes, CAPTURE_MAX_BYTES),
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
    expect(
      captureWritten({
        path: 'src/content/captures/ravel.webp',
        side: CAPTURE_SIDE_PX,
        bytes: 34_560,
      }),
    ).toBe('Wrote src/content/captures/ravel.webp: 960 by 960px, 34,560 bytes');
  });

  it('the message of an output over the limit names the bytes and the limit', () => {
    expect(outputTooLarge(CAPTURE_MAX_BYTES + 1, CAPTURE_MAX_BYTES)).toBe(
      'the output is 65001 bytes, more than 65000',
    );
  });
});

describe('make-capture reads its arguments (work R-13)', () => {
  it('reads a source, a slug and three whole numbers', () => {
    expect(
      readRequest(['shot.png', 'marys-land-farm', '12', '0', '1024']),
    ).toEqual({
      source: 'shot.png',
      name: CaptureSlug.MarysLandFarm,
      left: 12,
      top: 0,
      size: 1024,
    });
  });

  it.each([
    [['shot.png', 'ravel', '0', '0'], CaptureError.Usage],
    [['shot.png', 'ravel', '0', '0', '960', 'extra'], CaptureError.Usage],
    [['shot.png', 'nudgyt', '0', '0', '960'], unknownName('nudgyt')],
    [['shot.png', 'Ravel', '0', '0', '960'], unknownName('Ravel')],
    [['shot.png', 'Portrait', '0', '0', '960'], unknownName('Portrait')],
    [['shot.png', 'ravel', '-1', '0', '960'], CaptureError.NotWholeNumber],
    [['shot.png', 'ravel', '0', '1.5', '960'], CaptureError.NotWholeNumber],
    [['shot.png', 'ravel', '0', '0', 'big'], CaptureError.NotWholeNumber],
  ])('%j is refused', (args, problem) => {
    expect(readRequest(args)).toEqual({ problem });
  });

  it('names the three slugs, the three small captures and the two files of the portrait when the name is not one of them', () => {
    expect(unknownName('nudgyt')).toBe(
      'nudgyt is not the name of an image: continue, marys-land-farm, ravel, continue-small, marys-land-farm-small, ravel-small, portrait, portrait-small',
    );
  });

  it('a refusal on the command line exits 1, prints the problem, and writes no file', async () => {
    const root = temporaryFolder(FOLDER_PREFIX);
    const source = await plainSource(root);
    const run = runIn(root, [source, 'nudgyt', '0', '0', '960']);
    expect(run.status).toBe(ExitCode.Failure);
    expect(run.stderr).toContain(unknownName('nudgyt'));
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

describe('make-capture: the portrait (home-sections R-14)', () => {
  it('reads portrait in the place of a slug', () => {
    expect(readRequest(['face.webp', 'portrait', '0', '0', '960'])).toEqual({
      source: 'face.webp',
      name: ImageName.Portrait,
      left: 0,
      top: 0,
      size: CAPTURE_SIDE_PX,
    });
  });

  it('writes the portrait to src/content/portrait.webp, and each capture to src/content/captures', () => {
    expect(PORTRAIT_PATH).toBe(join('src', 'content', 'portrait.webp'));
    expect(
      Object.values(ImageName).map((name) => [name, folderOf(name)]),
    ).toEqual([
      [CaptureSlug.Continue, CAPTURE_FOLDER],
      [CaptureSlug.MarysLandFarm, CAPTURE_FOLDER],
      [CaptureSlug.Ravel, CAPTURE_FOLDER],
      [SmallCapture.ContinueSmall, CAPTURE_FOLDER],
      [SmallCapture.MarysLandFarmSmall, CAPTURE_FOLDER],
      [SmallCapture.RavelSmall, CAPTURE_FOLDER],
      [ImageName.Portrait, PORTRAIT_FOLDER],
      [ImageName.PortraitSmall, PORTRAIT_FOLDER],
    ]);
  });

  it('runs from the command line into src/content/portrait.webp, a WebP of 960 by 960px with no metadata, and writes nothing in the folder of the captures', async () => {
    const root = temporaryFolder(FOLDER_PREFIX);
    const source = join(root, 'face.png');
    await plainImage(SOURCE_WIDTH, SOURCE_HEIGHT)
      .withExif({ IFD0: { Copyright: 'Jeff', Software: 'a phone' } })
      .png()
      .toFile(source);
    const run = runIn(root, [source, 'portrait', '0', '0', '1000']);
    expect(run.status).toBe(ExitCode.Success);
    expect(run.stdout).toContain(PORTRAIT_PATH);
    const path = join(root, PORTRAIT_PATH);
    expect(filesIn(join(root, 'src'))).toEqual([path]);
    const metadata = await sharp(path).metadata();
    expect([
      metadata.format,
      metadata.width,
      metadata.height,
      metadata.exif,
    ]).toEqual(['webp', CAPTURE_SIDE_PX, CAPTURE_SIDE_PX, undefined]);
  });

  it('a square out of the source stops with an error and writes no file', async () => {
    const root = temporaryFolder(FOLDER_PREFIX);
    const source = await plainSource(root);
    const run = runIn(root, [
      source,
      'portrait',
      String(SOURCE_WIDTH - CAPTURE_SIDE_PX + 1),
      '0',
      String(CAPTURE_SIDE_PX),
    ]);
    expect(run.status).toBe(ExitCode.Failure);
    expect(run.stderr).toContain(CaptureError.OutsideSource);
    expect(filesIn(root)).toEqual([source]);
  });

  it('an output over the limit stops with an error, writes no file, and leaves the earlier portrait as it was', async () => {
    const folder = temporaryFolder(FOLDER_PREFIX);
    const source = await noiseSource(folder);
    const earlier = join(folder, 'portrait.webp');
    writeFileSync(earlier, EARLIER_BYTES);
    const outcome = await makeCapture(
      requestOf(source, { name: ImageName.Portrait }),
      folder,
    );
    expect(outcome).toEqual({
      problem: expect.stringMatching(
        /^the output is \d+ bytes, more than 65000$/,
      ),
    });
    expect(filesIn(folder)).toEqual([source, earlier].toSorted());
    expect(readFileSync(earlier, 'utf8')).toBe(EARLIER_BYTES);
  });
});

describe('make-capture: the quality of each name (captures R-04, I-02, I-03)', () => {
  it('gives quality 50 to each study slug and to each small capture (index-home D1), and quality 80 to the two files of the portrait', () => {
    expect(
      Object.values(ImageName).map((name) => [name, webpQualityOf(name)]),
    ).toEqual([
      [CaptureSlug.Continue, QUALITY_OF_A_STUDY_CAPTURE],
      [CaptureSlug.MarysLandFarm, QUALITY_OF_A_STUDY_CAPTURE],
      [CaptureSlug.Ravel, QUALITY_OF_A_STUDY_CAPTURE],
      [SmallCapture.ContinueSmall, QUALITY_OF_A_STUDY_CAPTURE],
      [SmallCapture.MarysLandFarmSmall, QUALITY_OF_A_STUDY_CAPTURE],
      [SmallCapture.RavelSmall, QUALITY_OF_A_STUDY_CAPTURE],
      [ImageName.Portrait, QUALITY_OF_THE_PORTRAIT],
      [ImageName.PortraitSmall, QUALITY_OF_THE_PORTRAIT],
    ]);
  });

  it('writes a capture of a slug byte for byte as sharp at quality 50, and the portrait as sharp at quality 80, from one source', async () => {
    const folder = temporaryFolder(FOLDER_PREFIX);
    const source = await pngSource(folder, 'under.png', noiseUnderTheLimit());
    const capture = await writtenCapture(
      requestOf(source),
      join(folder, 'captures'),
    );
    const portrait = await writtenCapture(
      requestOf(source, { name: ImageName.Portrait }),
      join(folder, 'portraits'),
    );
    const atCaptureQuality = await encodedAt(
      source,
      QUALITY_OF_A_STUDY_CAPTURE,
    );
    const atPortraitQuality = await encodedAt(source, QUALITY_OF_THE_PORTRAIT);
    expect(atCaptureQuality.equals(atPortraitQuality)).toBe(false);
    expect(capture.equals(atCaptureQuality)).toBe(true);
    expect(portrait.equals(atPortraitQuality)).toBe(true);
  });

  it('two encodes of one source give the same bytes', async () => {
    const folder = temporaryFolder(FOLDER_PREFIX);
    const source = await pngSource(folder, 'under.png', noiseUnderTheLimit());
    const first = await writtenCapture(
      requestOf(source),
      join(folder, 'first'),
    );
    const second = await writtenCapture(
      requestOf(source),
      join(folder, 'second'),
    );
    expect(first.equals(second)).toBe(true);
  });
});

describe('make-capture: the small photograph (index-foundation R-17)', () => {
  it('gives the side 120 and the limit 2,000 to the small photograph, 216 and 8,000 to each small capture (index-home I-02), and 960 and 65,000 to each other name', () => {
    expect(
      Object.values(ImageName).map((name) => [
        name,
        sideOf(name),
        maxBytesOf(name),
      ]),
    ).toEqual([
      [CaptureSlug.Continue, CAPTURE_SIDE_PX, CAPTURE_MAX_BYTES],
      [CaptureSlug.MarysLandFarm, CAPTURE_SIDE_PX, CAPTURE_MAX_BYTES],
      [CaptureSlug.Ravel, CAPTURE_SIDE_PX, CAPTURE_MAX_BYTES],
      [SmallCapture.ContinueSmall, 216, 8_000],
      [SmallCapture.MarysLandFarmSmall, 216, 8_000],
      [SmallCapture.RavelSmall, 216, 8_000],
      [ImageName.Portrait, CAPTURE_SIDE_PX, CAPTURE_MAX_BYTES],
      [ImageName.PortraitSmall, 120, 2_000],
    ]);
  });

  it('runs from the command line into src/content/portrait-small.webp, a WebP of 120 by 120px, and prints its side', async () => {
    const root = temporaryFolder(FOLDER_PREFIX);
    const run = runIn(root, [
      await plainSource(root),
      'portrait-small',
      '0',
      '0',
      '960',
    ]);
    expect(run.status).toBe(ExitCode.Success);
    expect(run.stdout).toMatch(/120 by 120px, [\d,]+ bytes/);
    const path = join(root, PORTRAIT_SMALL_PATH);
    expect(filesIn(join(root, 'src'))).toEqual([path]);
    const { format, width, height } = await sharp(path).metadata();
    expect([format, width, height]).toEqual([
      'webp',
      PORTRAIT_SMALL_SIDE_PX,
      PORTRAIT_SMALL_SIDE_PX,
    ]);
  });

  it('a picture of noise gives more than 2,000 bytes: it stops, gives the bytes and the limit, and leaves the earlier file as it was', async () => {
    const folder = temporaryFolder(FOLDER_PREFIX);
    const source = await noiseSource(folder);
    const earlier = join(folder, 'portrait-small.webp');
    writeFileSync(earlier, EARLIER_BYTES);
    const outcome = await makeCapture(
      requestOf(source, { name: ImageName.PortraitSmall }),
      folder,
    );
    expect(outcome).toEqual({
      problem: expect.stringMatching(
        new RegExp(
          `^the output is \\d+ bytes, more than ${PORTRAIT_SMALL_MAX_BYTES}$`,
        ),
      ),
    });
    expect(filesIn(folder)).toEqual([source, earlier].toSorted());
    expect(readFileSync(earlier, 'utf8')).toBe(EARLIER_BYTES);
  });

  it('a square under 960px is refused for the small photograph too', () => {
    expect(
      squareProblem(
        requestOf('face.webp', {
          name: ImageName.PortraitSmall,
          size: CAPTURE_SIDE_PX - 1,
        }),
        { width: CAPTURE_SIDE_PX, height: CAPTURE_SIDE_PX },
      ),
    ).toBe(squareTooSmall(CAPTURE_SIDE_PX - 1));
  });
});

describe('make-capture: a small capture (index-home R-19)', () => {
  it('runs from the command line into src/content/captures, a WebP of 216 by 216px, and prints its side', async () => {
    const root = temporaryFolder(FOLDER_PREFIX);
    const run = runIn(root, [
      await plainSource(root),
      'ravel-small',
      '0',
      '0',
      '960',
    ]);
    expect(run.status).toBe(ExitCode.Success);
    expect(run.stdout).toMatch(/216 by 216px, [\d,]+ bytes/);
    const path = join(root, CAPTURE_FOLDER, 'ravel-small.webp');
    expect(filesIn(join(root, 'src'))).toEqual([path]);
    const { format, width, height } = await sharp(path).metadata();
    expect([format, width, height]).toEqual([
      'webp',
      CAPTURE_SMALL_SIDE_PX,
      CAPTURE_SMALL_SIDE_PX,
    ]);
  });

  it('a picture of coarse noise gives more than 8,000 bytes: it stops, gives the bytes and the limit, and leaves the earlier file as it was', async () => {
    const folder = temporaryFolder(FOLDER_PREFIX);
    const source = await pngSource(
      folder,
      'coarse.png',
      noiseBetweenTheLimits(),
    );
    const earlier = join(folder, 'ravel-small.webp');
    writeFileSync(earlier, EARLIER_BYTES);
    const outcome = await makeCapture(
      requestOf(source, { name: SmallCapture.RavelSmall }),
      folder,
    );
    expect(outcome).toEqual({
      problem: expect.stringMatching(
        new RegExp(
          `^the output is \\d+ bytes, more than ${CAPTURE_SMALL_MAX_BYTES}$`,
        ),
      ),
    });
    expect(filesIn(folder)).toEqual([source, earlier].toSorted());
    expect(readFileSync(earlier, 'utf8')).toBe(EARLIER_BYTES);
  });
});
