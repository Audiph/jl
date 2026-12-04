import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import {
  CAPTURE_FOLDER,
  CAPTURE_FORMAT,
  CAPTURE_MAX_BYTES,
  CAPTURE_SIDE_PX,
  captureFileName,
  CaptureSlug,
} from '../../../scripts/capture-limits.ts';
import { folderWith } from '../../../scripts/__test__/helpers/files.ts';
import {
  noiseImage,
  plainImage,
} from '../../../scripts/__test__/helpers/images.ts';
import { CAPTURES } from '../captures';
import { StudySlug } from '../studies';

const FOLDER_PREFIX = 'jl-captures-';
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
  const slugNames: ReadonlyArray<string> =
    Object.values(StudySlug).map(captureFileName);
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
      .filter((slug) => !names.includes(captureFileName(slug)))
      .map((slug) => `${slug} ${CaptureProblem.Missing}`),
  );
};

const squareImage = (side: number) => plainImage(side, side);

const goodCapture = (): Promise<Buffer> =>
  squareImage(CAPTURE_SIDE_PX).webp().toBuffer();

const folderOf = (files: Readonly<Record<string, Buffer>>): string =>
  folderWith(FOLDER_PREFIX, files);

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
    expect(await captureProblems(folderOf(await goodFolder()))).toEqual([]);
  });

  it('a PNG under the name of a slug fails', async () => {
    const folder = folderOf({
      ...(await goodFolder()),
      'ravel.webp': await squareImage(CAPTURE_SIDE_PX).png().toBuffer(),
    });
    expect(await captureProblems(folder)).toEqual([
      `ravel.webp ${CaptureProblem.NotWebp}`,
    ]);
  });

  it('a WebP of 961px fails', async () => {
    const folder = folderOf({
      ...(await goodFolder()),
      'continue.webp': await squareImage(CAPTURE_SIDE_PX + 1)
        .webp()
        .toBuffer(),
    });
    expect(await captureProblems(folder)).toEqual([
      `continue.webp ${CaptureProblem.NotSquare}`,
    ]);
  });

  it('a WebP over 150,000 bytes fails', async () => {
    const noise = await noiseImage(CAPTURE_SIDE_PX, CAPTURE_SIDE_PX)
      .webp(LOSSLESS)
      .toBuffer();
    expect(noise.length).toBeGreaterThan(CAPTURE_MAX_BYTES);
    const folder = folderOf({
      ...(await goodFolder()),
      'marys-land-farm.webp': noise,
    });
    expect(await captureProblems(folder)).toEqual([
      `marys-land-farm.webp ${CaptureProblem.TooLarge}`,
    ]);
  });

  it('a file that is not named for a slug fails, the temporary file of the script included', async () => {
    const folder = folderOf({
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
    expect(await captureProblems(folderOf(twoFiles))).toEqual([
      `ravel ${CaptureProblem.Missing}`,
    ]);
  });
});

describe('the captures module (work I-01, R-05)', () => {
  it('gives each study its capture, with the dimensions of its file', () => {
    expect(Object.keys(CAPTURES)).toEqual(Object.values(StudySlug));
    expect(
      Object.values(StudySlug).map((slug) => [
        slug,
        CAPTURES[slug].width,
        CAPTURES[slug].height,
        CAPTURES[slug].src.endsWith(`/${captureFileName(slug)}`),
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
