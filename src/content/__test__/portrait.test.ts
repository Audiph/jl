import { join } from 'node:path';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import {
  CAPTURE_MAX_BYTES,
  CAPTURE_SIDE_PX,
  PORTRAIT_PATH,
  PORTRAIT_SMALL_MAX_BYTES,
  PORTRAIT_SMALL_PATH,
  PORTRAIT_SMALL_SIDE_PX,
} from '../../../scripts/capture-limits.ts';
import { folderWith } from '../../../scripts/__test__/helpers/files.ts';
import {
  EARLIER_CAPTURE_MAX_BYTES,
  type ImageLimits,
  LimitProblem,
  limitProblems,
  LOSSLESS,
  noiseBetweenTheLimits,
  noiseImage,
  squareImage,
} from '../../../scripts/__test__/helpers/images.ts';

const FOLDER_PREFIX = 'jl-portrait-';
const XMP_PACKET =
  '<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:creator>Jeff</dc:creator></rdf:Description></rdf:RDF></x:xmpmeta>';
const SRGB_PROFILE = 'srgb';

const PORTRAIT_NAME = 'portrait.webp';

enum PortraitProblem {
  Exif = 'holds EXIF data',
  Xmp = 'holds XMP data',
  Iptc = 'holds IPTC data',
  Icc = 'holds an ICC profile',
}

const portraitProblems = async (
  path: string,
  limits?: ImageLimits,
): Promise<ReadonlyArray<LimitProblem | PortraitProblem>> => {
  const { exif, xmp, iptc, icc } = await sharp(path).metadata();
  return [
    await limitProblems(path, limits),
    exif === undefined ? [] : [PortraitProblem.Exif],
    xmp === undefined ? [] : [PortraitProblem.Xmp],
    iptc === undefined ? [] : [PortraitProblem.Iptc],
    icc === undefined ? [] : [PortraitProblem.Icc],
  ].flat();
};

const written = (bytes: Buffer): string =>
  join(folderWith(FOLDER_PREFIX, { [PORTRAIT_NAME]: bytes }), PORTRAIT_NAME);

describe('the file of the photograph (home-sections I-01, R-14)', () => {
  it('src/content/portrait.webp is a WebP of 960 by 960px, 65,000 bytes at most, with no EXIF, XMP, IPTC or ICC data', async () => {
    expect(await portraitProblems(PORTRAIT_PATH)).toEqual([]);
  });

  it('a plain WebP of 960px passes', async () => {
    const path = written(await squareImage().webp().toBuffer());
    expect(await portraitProblems(path)).toEqual([]);
  });

  it('a WebP with EXIF data fails', async () => {
    const path = written(
      await squareImage()
        .withExif({ IFD0: { Copyright: 'Jeff', Software: 'a phone' } })
        .webp()
        .toBuffer(),
    );
    expect(await portraitProblems(path)).toEqual([PortraitProblem.Exif]);
  });

  it('a WebP with XMP data fails', async () => {
    const path = written(
      await squareImage().withXmp(XMP_PACKET).webp().toBuffer(),
    );
    expect(await portraitProblems(path)).toEqual([PortraitProblem.Xmp]);
  });

  it('a WebP with an ICC profile fails', async () => {
    const path = written(
      await squareImage().withIccProfile(SRGB_PROFILE).webp().toBuffer(),
    );
    expect(await portraitProblems(path)).toEqual([PortraitProblem.Icc]);
  });

  it('a WebP of 961px fails', async () => {
    const path = written(
      await squareImage(CAPTURE_SIDE_PX + 1)
        .webp()
        .toBuffer(),
    );
    expect(await portraitProblems(path)).toEqual([LimitProblem.NotSquare]);
  });

  it('a PNG under the name of the portrait fails', async () => {
    const path = written(await squareImage().png().toBuffer());
    expect(await portraitProblems(path)).toEqual([LimitProblem.NotWebp]);
  });

  it('a WebP over 65,000 bytes fails', async () => {
    const noise = await noiseImage(CAPTURE_SIDE_PX, CAPTURE_SIDE_PX)
      .webp(LOSSLESS)
      .toBuffer();
    expect(noise.length).toBeGreaterThan(CAPTURE_MAX_BYTES);
    expect(await portraitProblems(written(noise))).toEqual([
      LimitProblem.TooLarge,
    ]);
  });

  it('a WebP over 65,000 bytes and under the earlier limit of 150,000 fails (captures I-01)', async () => {
    const heavier = await noiseBetweenTheLimits().webp().toBuffer();
    expect(heavier.length).toBeGreaterThan(CAPTURE_MAX_BYTES);
    expect(heavier.length).toBeLessThan(EARLIER_CAPTURE_MAX_BYTES);
    expect(await portraitProblems(written(heavier))).toEqual([
      LimitProblem.TooLarge,
    ]);
  });
});

const SMALL_LIMITS: ImageLimits = {
  side: PORTRAIT_SMALL_SIDE_PX,
  maxBytes: PORTRAIT_SMALL_MAX_BYTES,
};
const MAX_MEAN_DIFFERENCE = 3;
const BRIGHTER = { brightness: 1.1 };
const OTHER_SQUARE_SIDE = 900;
const SMALL_QUALITY = { quality: 80 };

type Picture = Buffer | string;

const channelsAtSmallSide = (picture: Picture): Promise<Buffer> =>
  sharp(picture)
    .resize(PORTRAIT_SMALL_SIDE_PX, PORTRAIT_SMALL_SIDE_PX)
    .removeAlpha()
    .raw()
    .toBuffer();

const meanDifference = async (
  first: Picture,
  second: Picture,
): Promise<number> => {
  const [left, right] = await Promise.all(
    [first, second].map(channelsAtSmallSide),
  );
  if (left === undefined || right === undefined) return Number.NaN;
  return (
    left.reduce(
      (sum, channel, index) => sum + Math.abs(channel - (right[index] ?? 0)),
      0,
    ) / left.length
  );
};

describe('the small photograph of the top row (index-foundation I-06)', () => {
  it('src/content/portrait-small.webp is a WebP of 120 by 120px, 2,000 bytes at most, with no EXIF, XMP, IPTC or ICC data', async () => {
    expect(await portraitProblems(PORTRAIT_SMALL_PATH, SMALL_LIMITS)).toEqual(
      [],
    );
  });

  it('shows the picture of portrait.webp: the mean difference of a channel is 3 of 255 or less', async () => {
    expect(
      await meanDifference(PORTRAIT_PATH, PORTRAIT_SMALL_PATH),
    ).toBeLessThanOrEqual(MAX_MEAN_DIFFERENCE);
  });

  it('a small file made from a brighter photograph fails the check', async () => {
    const brighter = await sharp(PORTRAIT_PATH)
      .modulate(BRIGHTER)
      .resize(PORTRAIT_SMALL_SIDE_PX, PORTRAIT_SMALL_SIDE_PX)
      .webp(SMALL_QUALITY)
      .toBuffer();
    expect(await meanDifference(PORTRAIT_PATH, brighter)).toBeGreaterThan(
      MAX_MEAN_DIFFERENCE,
    );
  });

  it('a small file made from a different square fails the check', async () => {
    const otherSquare = await sharp(PORTRAIT_PATH)
      .extract({
        left: 0,
        top: 0,
        width: OTHER_SQUARE_SIDE,
        height: OTHER_SQUARE_SIDE,
      })
      .resize(PORTRAIT_SMALL_SIDE_PX, PORTRAIT_SMALL_SIDE_PX)
      .webp(SMALL_QUALITY)
      .toBuffer();
    expect(await meanDifference(PORTRAIT_PATH, otherSquare)).toBeGreaterThan(
      MAX_MEAN_DIFFERENCE,
    );
  });
});
