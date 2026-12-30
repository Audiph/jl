import { join } from 'node:path';

export const CAPTURE_SIDE_PX = 960;
export const CAPTURE_SMALL_SIDE_PX = 216;
export const PORTRAIT_SMALL_SIDE_PX = 120;
export const CAPTURE_MAX_BYTES = 65_000;
export const CAPTURE_SMALL_MAX_BYTES = 8_000;
export const PORTRAIT_SMALL_MAX_BYTES = 2_000;
export const CAPTURE_WEBP_QUALITY = 50;
export const PORTRAIT_WEBP_QUALITY = 80;
export const CONTENT_FOLDER = join('src', 'content');
export const CAPTURE_FOLDER = join(CONTENT_FOLDER, 'captures');
export const CAPTURE_EXTENSION = '.webp';
export const CAPTURE_FORMAT = 'webp';

export const CaptureSlug = {
  Continue: 'continue',
  MarysLandFarm: 'marys-land-farm',
  Ravel: 'ravel',
} as const;
export type CaptureSlug = (typeof CaptureSlug)[keyof typeof CaptureSlug];

export const SmallCapture = {
  ContinueSmall: 'continue-small',
  MarysLandFarmSmall: 'marys-land-farm-small',
  RavelSmall: 'ravel-small',
} as const;
export type SmallCapture = (typeof SmallCapture)[keyof typeof SmallCapture];

export const PORTRAIT_FOLDER = CONTENT_FOLDER;

export const ImageName = {
  ...CaptureSlug,
  ...SmallCapture,
  Portrait: 'portrait',
  PortraitSmall: 'portrait-small',
} as const;
export type ImageName = (typeof ImageName)[keyof typeof ImageName];

export const captureFileName = (name: ImageName): string =>
  `${name}${CAPTURE_EXTENSION}`;

export const PORTRAIT_PATH = join(
  PORTRAIT_FOLDER,
  captureFileName(ImageName.Portrait),
);

export const PORTRAIT_SMALL_PATH = join(
  PORTRAIT_FOLDER,
  captureFileName(ImageName.PortraitSmall),
);

const PORTRAIT_NAMES: ReadonlyArray<ImageName> = [
  ImageName.Portrait,
  ImageName.PortraitSmall,
];

const isPortrait = (name: ImageName): boolean => PORTRAIT_NAMES.includes(name);

export const folderOf = (name: ImageName): string =>
  isPortrait(name) ? PORTRAIT_FOLDER : CAPTURE_FOLDER;

export const webpQualityOf = (name: ImageName): number =>
  isPortrait(name) ? PORTRAIT_WEBP_QUALITY : CAPTURE_WEBP_QUALITY;

const SMALL_CAPTURE_NAMES: ReadonlyArray<ImageName> =
  Object.values(SmallCapture);

const isSmallCapture = (name: ImageName): boolean =>
  SMALL_CAPTURE_NAMES.includes(name);

export const sideOf = (name: ImageName): number => {
  if (name === ImageName.PortraitSmall) return PORTRAIT_SMALL_SIDE_PX;
  return isSmallCapture(name) ? CAPTURE_SMALL_SIDE_PX : CAPTURE_SIDE_PX;
};

export const maxBytesOf = (name: ImageName): number => {
  if (name === ImageName.PortraitSmall) return PORTRAIT_SMALL_MAX_BYTES;
  return isSmallCapture(name) ? CAPTURE_SMALL_MAX_BYTES : CAPTURE_MAX_BYTES;
};
