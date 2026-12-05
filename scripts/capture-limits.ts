import { join } from 'node:path';

export const CAPTURE_SIDE_PX = 960;
export const CAPTURE_MAX_BYTES = 150_000;
export const CAPTURE_FOLDER = join('src', 'content', 'captures');
export const CAPTURE_EXTENSION = '.webp';
export const CAPTURE_FORMAT = 'webp';

export const CaptureSlug = {
  Continue: 'continue',
  MarysLandFarm: 'marys-land-farm',
  Ravel: 'ravel',
} as const;
export type CaptureSlug = (typeof CaptureSlug)[keyof typeof CaptureSlug];

export const PORTRAIT_FOLDER = join('src', 'content');

export const ImageName = { ...CaptureSlug, Portrait: 'portrait' } as const;
export type ImageName = (typeof ImageName)[keyof typeof ImageName];

export const captureFileName = (name: ImageName): string =>
  `${name}${CAPTURE_EXTENSION}`;

export const PORTRAIT_PATH = join(
  PORTRAIT_FOLDER,
  captureFileName(ImageName.Portrait),
);

export const folderOf = (name: ImageName): string =>
  name === ImageName.Portrait ? PORTRAIT_FOLDER : CAPTURE_FOLDER;
