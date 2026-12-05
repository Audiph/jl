import { statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import {
  CAPTURE_FORMAT,
  CAPTURE_MAX_BYTES,
  CAPTURE_SIDE_PX,
  PORTRAIT_PATH,
} from '../../../scripts/capture-limits.ts';
import { temporaryFolder } from '../../../scripts/__test__/helpers/files.ts';
import {
  noiseImage,
  plainImage,
} from '../../../scripts/__test__/helpers/images.ts';

const FOLDER_PREFIX = 'jl-portrait-';
const LOSSLESS = { lossless: true };
const XMP_PACKET =
  '<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:creator>Jeff</dc:creator></rdf:Description></rdf:RDF></x:xmpmeta>';
const SRGB_PROFILE = 'srgb';

enum PortraitProblem {
  NotWebp = 'is not a WebP file',
  NotSquare = 'is not 960 by 960px',
  TooLarge = 'is more than 150,000 bytes',
  Exif = 'holds EXIF data',
  Xmp = 'holds XMP data',
  Iptc = 'holds IPTC data',
  Icc = 'holds an ICC profile',
}

const portraitProblems = async (
  path: string,
): Promise<ReadonlyArray<PortraitProblem>> => {
  const { format, width, height, exif, xmp, iptc, icc } =
    await sharp(path).metadata();
  return [
    format === CAPTURE_FORMAT ? [] : [PortraitProblem.NotWebp],
    width === CAPTURE_SIDE_PX && height === CAPTURE_SIDE_PX
      ? []
      : [PortraitProblem.NotSquare],
    statSync(path).size <= CAPTURE_MAX_BYTES ? [] : [PortraitProblem.TooLarge],
    exif === undefined ? [] : [PortraitProblem.Exif],
    xmp === undefined ? [] : [PortraitProblem.Xmp],
    iptc === undefined ? [] : [PortraitProblem.Iptc],
    icc === undefined ? [] : [PortraitProblem.Icc],
  ].flat();
};

const square = (side: number = CAPTURE_SIDE_PX) => plainImage(side, side);

const written = (name: string, bytes: Buffer): string => {
  const path = join(temporaryFolder(FOLDER_PREFIX), name);
  writeFileSync(path, bytes);
  return path;
};

describe('the file of the photograph (home-sections I-01, R-14)', () => {
  it('src/content/portrait.webp is a WebP of 960 by 960px, 150,000 bytes at most, with no EXIF, XMP, IPTC or ICC data', async () => {
    expect(await portraitProblems(PORTRAIT_PATH)).toEqual([]);
  });

  it('a plain WebP of 960px passes', async () => {
    const path = written('portrait.webp', await square().webp().toBuffer());
    expect(await portraitProblems(path)).toEqual([]);
  });

  it('a WebP with EXIF data fails', async () => {
    const path = written(
      'portrait.webp',
      await square()
        .withExif({ IFD0: { Copyright: 'Jeff', Software: 'a phone' } })
        .webp()
        .toBuffer(),
    );
    expect(await portraitProblems(path)).toEqual([PortraitProblem.Exif]);
  });

  it('a WebP with XMP data fails', async () => {
    const path = written(
      'portrait.webp',
      await square().withXmp(XMP_PACKET).webp().toBuffer(),
    );
    expect(await portraitProblems(path)).toEqual([PortraitProblem.Xmp]);
  });

  it('a WebP with an ICC profile fails', async () => {
    const path = written(
      'portrait.webp',
      await square().withIccProfile(SRGB_PROFILE).webp().toBuffer(),
    );
    expect(await portraitProblems(path)).toEqual([PortraitProblem.Icc]);
  });

  it('a WebP of 961px fails', async () => {
    const path = written(
      'portrait.webp',
      await square(CAPTURE_SIDE_PX + 1)
        .webp()
        .toBuffer(),
    );
    expect(await portraitProblems(path)).toEqual([PortraitProblem.NotSquare]);
  });

  it('a PNG under the name of the portrait fails', async () => {
    const path = written('portrait.webp', await square().png().toBuffer());
    expect(await portraitProblems(path)).toEqual([PortraitProblem.NotWebp]);
  });

  it('a WebP over 150,000 bytes fails', async () => {
    const noise = await noiseImage(CAPTURE_SIDE_PX, CAPTURE_SIDE_PX)
      .webp(LOSSLESS)
      .toBuffer();
    expect(noise.length).toBeGreaterThan(CAPTURE_MAX_BYTES);
    expect(await portraitProblems(written('portrait.webp', noise))).toEqual([
      PortraitProblem.TooLarge,
    ]);
  });
});
