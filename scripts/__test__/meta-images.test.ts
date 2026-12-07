import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { HeroText } from '../../src/copy.ts';
import { imagesOfIco, RGBA_CHANNELS } from './helpers/ico.ts';
import {
  APPLE_ICON,
  FAVICON,
  FAVICON_SIZES,
  ICON_PAGE,
  MAKE_COMMAND,
  SHARE_ALT,
  SHARE_IMAGE,
  SHARE_PAGE,
} from '../make-meta-images.ts';

const MADE_AGAIN = `the share image was made from another headline: run ${MAKE_COMMAND}`;

interface ImageShape {
  readonly format: string | undefined;
  readonly width: number | undefined;
  readonly height: number | undefined;
  readonly channels: number | undefined;
}

const shapeOf = async (image: Uint8Array | string): Promise<ImageShape> => {
  const { format, width, height, channels } = await sharp(image).metadata();
  return { format, width, height, channels };
};

describe('the alt text of the share image is the headline (I-03)', () => {
  it('src/app/opengraph-image.alt.txt holds HeroText.Headline, with nothing after it', () => {
    expect(readFileSync(SHARE_ALT, 'utf8'), MADE_AGAIN).toBe(HeroText.Headline);
  });
});

describe('the images in src/app (R-04, R-05)', () => {
  it('the share image is a PNG of 1200 by 630px', async () => {
    expect(await shapeOf(SHARE_IMAGE)).toEqual(
      expect.objectContaining({
        format: 'png',
        width: SHARE_PAGE.width,
        height: SHARE_PAGE.height,
      }),
    );
  });

  it('the iOS icon is a PNG of 180 by 180px', async () => {
    expect(await shapeOf(APPLE_ICON)).toEqual(
      expect.objectContaining({
        format: 'png',
        width: ICON_PAGE.width,
        height: ICON_PAGE.height,
      }),
    );
  });

  it('favicon.ico holds three RGBA PNG images of 16, 32 and 48px', async () => {
    const shapes = await Promise.all(
      imagesOfIco(readFileSync(FAVICON)).map(shapeOf),
    );
    expect(shapes).toEqual(
      FAVICON_SIZES.map((size) => ({
        format: 'png',
        width: size,
        height: size,
        channels: RGBA_CHANNELS,
      })),
    );
  });
});
