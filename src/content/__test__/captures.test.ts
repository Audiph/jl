import { randomBytes } from 'node:crypto';
import {
  mkdtempSync,
  readdirSync,
  realpathSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { describe, expect, it, onTestFinished } from 'vitest';
import {
  CAPTURE_EXTENSION,
  CAPTURE_FOLDER,
  CAPTURE_FORMAT,
  CAPTURE_MAX_BYTES,
  CAPTURE_SIDE_PX,
  CaptureSlug,
} from '../../../scripts/capture-limits.ts';
import { CAPTURES } from '../captures';
import { StudySlug } from '../studies';

const FOLDER_PREFIX = 'jl-captures-';
const CHANNELS = 3;
const PAPER = { r: 249, g: 250, b: 252 };
const LOSSLESS = { lossless: true };

enum CaptureProblem {
  NotASlug = 'is not named for a study slug',
  NotWebp = 'is not a WebP file',
  NotSquare = 'is not 960 by 960px',
  TooLarge = 'is more than 150,000 bytes',
  Missing = 'has no capture',
}

const captureProblems = async (
  folder: string,
): Promise<ReadonlyArray<string>> => {
  const names = readdirSync(folder);
  const slugNames: ReadonlyArray<string> = Object.values(StudySlug).map(
    (slug) => `${slug}${CAPTURE_EXTENSION}`,
  );
  const fileProblems = await Promise.all(
    names.map(async (name) => {
      if (!slugNames.includes(name))
        return [`${name} ${CaptureProblem.NotASlug}`];
      const path = join(folder, name);
      const { format, width, height } = await sharp(path).metadata();
      return [
        format === CAPTURE_FORMAT ? [] : [`${name} ${CaptureProblem.NotWebp}`],
        width === CAPTURE_SIDE_PX && height === CAPTURE_SIDE_PX
          ? []
          : [`${name} ${CaptureProblem.NotSquare}`],
        statSync(path).size <= CAPTURE_MAX_BYTES
          ? []
          : [`${name} ${CaptureProblem.TooLarge}`],
      ].flat();
    }),
  );
  return fileProblems.flat().concat(
    Object.values(StudySlug)
      .filter((slug) => !names.includes(`${slug}${CAPTURE_EXTENSION}`))
      .map((slug) => `${slug} ${CaptureProblem.Missing}`),
  );
};

const temporaryFolder = (): string => {
  const made = realpathSync(mkdtempSync(join(tmpdir(), FOLDER_PREFIX)));
  onTestFinished(() => rmSync(made, { recursive: true, force: true }));
  return made;
};

const plainImage = (side: number) =>
  sharp({
    create: {
      width: side,
      height: side,
      channels: CHANNELS,
      background: PAPER,
    },
  });

const goodCapture = (): Promise<Buffer> =>
  plainImage(CAPTURE_SIDE_PX).webp().toBuffer();

const folderOf = async (
  files: Readonly<Record<string, Buffer>>,
): Promise<string> => {
  const folder = temporaryFolder();
  Object.entries(files).forEach(([name, content]) =>
    writeFileSync(join(folder, name), content),
  );
  return folder;
};

const goodFolder = async (): Promise<Record<string, Buffer>> => ({
  'continue.webp': await goodCapture(),
  'marys-land-farm.webp': await goodCapture(),
  'ravel.webp': await goodCapture(),
});

describe('the files of the captures (work I-02)', () => {
  it('each file of src/content/captures is a WebP of 960 by 960px, 150,000 bytes at most, named for a study slug, and each slug has its file', async () => {
    expect(await captureProblems(CAPTURE_FOLDER)).toEqual([]);
  });

  it('a folder of three good captures passes', async () => {
    expect(await captureProblems(await folderOf(await goodFolder()))).toEqual(
      [],
    );
  });

  it('a PNG under the name of a slug fails', async () => {
    const folder = await folderOf({
      ...(await goodFolder()),
      'ravel.webp': await plainImage(CAPTURE_SIDE_PX).png().toBuffer(),
    });
    expect(await captureProblems(folder)).toEqual([
      `ravel.webp ${CaptureProblem.NotWebp}`,
    ]);
  });

  it('a WebP of 961px fails', async () => {
    const folder = await folderOf({
      ...(await goodFolder()),
      'continue.webp': await plainImage(CAPTURE_SIDE_PX + 1)
        .webp()
        .toBuffer(),
    });
    expect(await captureProblems(folder)).toEqual([
      `continue.webp ${CaptureProblem.NotSquare}`,
    ]);
  });

  it('a WebP over 150,000 bytes fails', async () => {
    const noise = await sharp(
      randomBytes(CAPTURE_SIDE_PX * CAPTURE_SIDE_PX * CHANNELS),
      {
        raw: {
          width: CAPTURE_SIDE_PX,
          height: CAPTURE_SIDE_PX,
          channels: CHANNELS,
        },
      },
    )
      .webp(LOSSLESS)
      .toBuffer();
    expect(noise.length).toBeGreaterThan(CAPTURE_MAX_BYTES);
    const folder = await folderOf({
      ...(await goodFolder()),
      'marys-land-farm.webp': noise,
    });
    expect(await captureProblems(folder)).toEqual([
      `marys-land-farm.webp ${CaptureProblem.TooLarge}`,
    ]);
  });

  it('a file that is not named for a slug fails, the temporary file of the script included', async () => {
    const folder = await folderOf({
      ...(await goodFolder()),
      'nudgyt.webp': await goodCapture(),
      'ravel.webp.part': await goodCapture(),
    });
    expect(await captureProblems(folder)).toEqual([
      `nudgyt.webp ${CaptureProblem.NotASlug}`,
      `ravel.webp.part ${CaptureProblem.NotASlug}`,
    ]);
  });

  it('a slug with no file fails', async () => {
    const { 'ravel.webp': _ravel, ...twoFiles } = await goodFolder();
    expect(await captureProblems(await folderOf(twoFiles))).toEqual([
      `ravel ${CaptureProblem.Missing}`,
    ]);
  });
});

describe('the captures module (work I-01, R-05)', () => {
  it('gives each study its capture, with the dimensions of its file', () => {
    expect(
      Object.entries(CAPTURES).map(([slug, capture]) => [
        slug,
        capture.width,
        capture.height,
        capture.src.endsWith(`/${slug}${CAPTURE_EXTENSION}`),
      ]),
    ).toEqual(
      Object.values(StudySlug).map((slug) => [
        slug,
        CAPTURE_SIDE_PX,
        CAPTURE_SIDE_PX,
        true,
      ]),
    );
  });

  it('the slugs the script accepts are the study slugs, in the same sequence', () => {
    expect(Object.values(CaptureSlug)).toEqual(Object.values(StudySlug));
  });
});
