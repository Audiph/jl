import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import {
  CAPTURE_FOLDER,
  CAPTURE_MAX_BYTES,
  CAPTURE_SIDE_PX,
  CAPTURE_SMALL_MAX_BYTES,
  CAPTURE_SMALL_SIDE_PX,
  captureFileName,
  CaptureSlug,
  type ImageName,
  maxBytesOf,
  sideOf,
  SmallCapture,
  webpQualityOf,
} from '../../../scripts/capture-limits.ts';
import { makeCapture } from '../../../scripts/make-capture.ts';
import {
  folderWith,
  temporaryFolder,
} from '../../../scripts/__test__/helpers/files.ts';
import {
  EARLIER_CAPTURE_MAX_BYTES,
  LimitProblem,
  limitProblems,
  LOSSLESS,
  noiseBetweenTheLimits,
  noiseImage,
  squareImage,
} from '../../../scripts/__test__/helpers/images.ts';
import { CAPTURES, SMALL_CAPTURES } from '../captures';
import { StudySlug } from '../studies';

const FOLDER_PREFIX = 'jl-captures-';
enum CaptureProblem {
  NotAnImage = 'is not the large or the small capture of a study',
  Missing = 'has no file',
  Stale = 'is not what the command makes from the large capture',
}

const SMALL_CAPTURE_OF: Readonly<Record<StudySlug, SmallCapture>> = {
  [StudySlug.Continue]: SmallCapture.ContinueSmall,
  [StudySlug.MarysLandFarm]: SmallCapture.MarysLandFarmSmall,
  [StudySlug.Ravel]: SmallCapture.RavelSmall,
};

const SLUGS = Object.values(StudySlug);

const CAPTURE_NAMES: ReadonlyArray<ImageName> = SLUGS.flatMap((slug) => [
  slug,
  SMALL_CAPTURE_OF[slug],
]);

const problemsOfFile = async (
  folder: string,
  file: string,
): Promise<ReadonlyArray<string>> => {
  const name = CAPTURE_NAMES.find((known) => captureFileName(known) === file);
  if (name === undefined) return [`${file} ${CaptureProblem.NotAnImage}`];
  const problems = await limitProblems(join(folder, file), {
    side: sideOf(name),
    maxBytes: maxBytesOf(name),
  });
  return problems.map((problem) => `${file} ${problem}`);
};

const captureProblems = async (
  folder: string,
): Promise<ReadonlyArray<string>> => {
  const files = readdirSync(folder);
  const fileProblems = await Promise.all(
    files.map((file) => problemsOfFile(folder, file)),
  );
  return fileProblems
    .flat()
    .concat(
      CAPTURE_NAMES.filter(
        (name) => !files.includes(captureFileName(name)),
      ).map((name) => `${name} ${CaptureProblem.Missing}`),
    );
};

const goodCapture = (): Promise<Buffer> =>
  squareImage(CAPTURE_SIDE_PX).webp().toBuffer();

const folderOf = (files: Readonly<Record<string, Buffer>>): string =>
  folderWith(FOLDER_PREFIX, files);

const smallCaptureOfSide = (side: number): Promise<Buffer> =>
  squareImage(side).webp().toBuffer();

const goodSmallCapture = (): Promise<Buffer> =>
  smallCaptureOfSide(CAPTURE_SMALL_SIDE_PX);

const goodFolder = async (): Promise<Record<string, Buffer>> => ({
  'continue.webp': await goodCapture(),
  'continue-small.webp': await goodSmallCapture(),
  'marys-land-farm.webp': await goodCapture(),
  'marys-land-farm-small.webp': await goodSmallCapture(),
  'ravel.webp': await goodCapture(),
  'ravel-small.webp': await goodSmallCapture(),
});

describe('the files of the captures (work I-02, index-home I-02)', () => {
  it('each study has a large WebP of 960 by 960px, 65,000 bytes at most, and a small one of 216 by 216px, 8,000 bytes at most, and src/content/captures holds no other file', async () => {
    expect(await captureProblems(CAPTURE_FOLDER)).toEqual([]);
  });

  it('a folder of the six good captures passes', async () => {
    expect(await captureProblems(folderOf(await goodFolder()))).toEqual([]);
  });

  it('a PNG under the name of a slug fails', async () => {
    const folder = folderOf({
      ...(await goodFolder()),
      'ravel.webp': await squareImage(CAPTURE_SIDE_PX).png().toBuffer(),
    });
    expect(await captureProblems(folder)).toEqual([
      `ravel.webp ${LimitProblem.NotWebp}`,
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
      `continue.webp ${LimitProblem.NotSquare}`,
    ]);
  });

  it('a WebP over 65,000 bytes fails', async () => {
    const noise = await noiseImage(CAPTURE_SIDE_PX, CAPTURE_SIDE_PX)
      .webp(LOSSLESS)
      .toBuffer();
    expect(noise.length).toBeGreaterThan(CAPTURE_MAX_BYTES);
    const folder = folderOf({
      ...(await goodFolder()),
      'marys-land-farm.webp': noise,
    });
    expect(await captureProblems(folder)).toEqual([
      `marys-land-farm.webp ${LimitProblem.TooLarge}`,
    ]);
  });

  it('a WebP over 65,000 bytes and under the earlier limit of 150,000 fails (captures I-01)', async () => {
    const heavier = await noiseBetweenTheLimits().webp().toBuffer();
    expect(heavier.length).toBeGreaterThan(CAPTURE_MAX_BYTES);
    expect(heavier.length).toBeLessThan(EARLIER_CAPTURE_MAX_BYTES);
    const folder = folderOf({
      ...(await goodFolder()),
      'continue.webp': heavier,
    });
    expect(await captureProblems(folder)).toEqual([
      `continue.webp ${LimitProblem.TooLarge}`,
    ]);
  });

  it('a file that is not named for a slug fails, the temporary file of the script included', async () => {
    const folder = folderOf({
      ...(await goodFolder()),
      'nudgyt.webp': await goodCapture(),
      'ravel.webp.part': await goodCapture(),
    });
    expect(await captureProblems(folder)).toEqual([
      `nudgyt.webp ${CaptureProblem.NotAnImage}`,
      `ravel.webp.part ${CaptureProblem.NotAnImage}`,
    ]);
  });

  it('a slug with no file fails', async () => {
    const { 'ravel.webp': _ravel, ...otherFiles } = await goodFolder();
    expect(await captureProblems(folderOf(otherFiles))).toEqual([
      `ravel ${CaptureProblem.Missing}`,
    ]);
  });

  it('a slug with no small file fails', async () => {
    const { 'continue-small.webp': _continue, ...otherFiles } =
      await goodFolder();
    expect(await captureProblems(folderOf(otherFiles))).toEqual([
      `continue-small ${CaptureProblem.Missing}`,
    ]);
  });

  it('a small WebP of 217px fails', async () => {
    const folder = folderOf({
      ...(await goodFolder()),
      'marys-land-farm-small.webp': await smallCaptureOfSide(
        CAPTURE_SMALL_SIDE_PX + 1,
      ),
    });
    expect(await captureProblems(folder)).toEqual([
      `marys-land-farm-small.webp ${LimitProblem.NotSquare}`,
    ]);
  });

  it('a small WebP over 8,000 bytes fails', async () => {
    const noise = await noiseImage(CAPTURE_SMALL_SIDE_PX, CAPTURE_SMALL_SIDE_PX)
      .webp(LOSSLESS)
      .toBuffer();
    expect(noise.length).toBeGreaterThan(CAPTURE_SMALL_MAX_BYTES);
    const folder = folderOf({
      ...(await goodFolder()),
      'ravel-small.webp': noise,
    });
    expect(await captureProblems(folder)).toEqual([
      `ravel-small.webp ${LimitProblem.TooLarge}`,
    ]);
  });
});

const largeCapturePath = (slug: StudySlug): string =>
  join(CAPTURE_FOLDER, captureFileName(slug));

const committedSmallCapture = (slug: StudySlug): Buffer =>
  readFileSync(join(CAPTURE_FOLDER, captureFileName(SMALL_CAPTURE_OF[slug])));

const madeAgain = async (slug: StudySlug): Promise<Buffer> => {
  const name = SMALL_CAPTURE_OF[slug];
  const folder = temporaryFolder(FOLDER_PREFIX);
  const outcome = await makeCapture(
    {
      source: largeCapturePath(slug),
      name,
      left: 0,
      top: 0,
      size: CAPTURE_SIDE_PX,
    },
    folder,
  );
  expect(outcome).not.toHaveProperty('problem');
  return readFileSync(join(folder, captureFileName(name)));
};

const staleProblems = async (
  slug: StudySlug,
  small: Buffer,
): Promise<ReadonlyArray<string>> =>
  small.equals(await madeAgain(slug))
    ? []
    : [`${SMALL_CAPTURE_OF[slug]} ${CaptureProblem.Stale}`];

const smallCaptureOfSquare = (slug: StudySlug, size: number): Promise<Buffer> =>
  sharp(largeCapturePath(slug))
    .extract({ left: 0, top: 0, width: size, height: size })
    .resize(CAPTURE_SMALL_SIDE_PX, CAPTURE_SMALL_SIDE_PX)
    .webp({ quality: webpQualityOf(SMALL_CAPTURE_OF[slug]) })
    .toBuffer();

describe('each small capture is made from the large one (index-home I-01)', () => {
  it.each(SLUGS)(
    'the committed small file of %s has the bytes that the command gives',
    async (slug) => {
      expect(await staleProblems(slug, committedSmallCapture(slug))).toEqual(
        [],
      );
    },
  );

  it.each(SLUGS)(
    'a small file of %s from a square of 959px fails',
    async (slug) => {
      const otherSquare = await smallCaptureOfSquare(slug, CAPTURE_SIDE_PX - 1);
      expect(await staleProblems(slug, otherSquare)).toEqual([
        `${SMALL_CAPTURE_OF[slug]} ${CaptureProblem.Stale}`,
      ]);
    },
  );

  it('the small file of a different study fails', async () => {
    expect(
      await staleProblems(
        StudySlug.Ravel,
        committedSmallCapture(StudySlug.Continue),
      ),
    ).toEqual([`ravel-small ${CaptureProblem.Stale}`]);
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

  it('gives each study its small capture, with the dimensions of its file (index-home R-01, I-02)', () => {
    expect(
      SLUGS.map((slug) => [
        SMALL_CAPTURES[slug].width,
        SMALL_CAPTURES[slug].height,
        SMALL_CAPTURES[slug].src.endsWith(`/${slug}-small.webp`),
      ]),
    ).toEqual(
      SLUGS.map(() => [CAPTURE_SMALL_SIDE_PX, CAPTURE_SMALL_SIDE_PX, true]),
    );
  });

  it('the slugs the script accepts are the study slugs, in the same sequence', () => {
    expect(Object.values(CaptureSlug)).toEqual(Object.values(StudySlug));
  });
});
