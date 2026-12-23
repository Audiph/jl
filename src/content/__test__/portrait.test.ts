import { join } from 'node:path';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import {
  CAPTURE_MAX_BYTES,
  CAPTURE_SIDE_PX,
  PORTRAIT_PATH,
} from '../../../scripts/capture-limits.ts';
import { folderWith } from '../../../scripts/__test__/helpers/files.ts';
import {
  EARLIER_CAPTURE_MAX_BYTES,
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
): Promise<ReadonlyArray<LimitProblem | PortraitProblem>> => {
  const { exif, xmp, iptc, icc } = await sharp(path).metadata();
  return [
    await limitProblems(path),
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
