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

export const captureFileName = (slug: CaptureSlug): string =>
  `${slug}${CAPTURE_EXTENSION}`;
