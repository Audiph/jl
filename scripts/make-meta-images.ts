import { existsSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { formatCount } from '../src/format.ts';
import {
  META_IMAGE_ATTRIBUTE,
  META_IMAGES_FLAG,
  META_IMAGES_ON,
} from '../src/meta-images.ts';
import { OUT_FOLDER } from './check-script-budget.ts';
import { ExitCode } from './exit-code.ts';
import {
  BASE64,
  type ChromeParts,
  type ChromeRun,
  ChromeStep,
  type ChromeTab,
  chromePathOf,
  DevTools,
  fail,
  isMessage,
  Media,
  openPage,
  type PageServer,
  type RunProblem,
  STEP_TIME_LIMIT_MS,
  startChrome,
  startFolderServer,
  stopAt as sharedStopAt,
  type Stoppable,
  within as sharedWithin,
  withServerAndChrome,
  writeInOrder,
} from './local-chrome.ts';
import { MetaFile } from './meta-files.ts';
import { messageOf } from './report.ts';

export const MAKE_COMMAND = 'npm run meta:images';
export const FLAG_SETTING = `${META_IMAGES_FLAG}=${META_IMAGES_ON}`;

const APP_FOLDER = join('src', 'app');
export const SHARE_IMAGE = join(APP_FOLDER, MetaFile.ShareImage);
export const FAVICON = join(APP_FOLDER, MetaFile.Favicon);
export const APPLE_ICON = join(APP_FOLDER, MetaFile.AppleIcon);
export const SHARE_ALT = join(APP_FOLDER, MetaFile.ShareAlt);

export const FAVICON_SIZES: ReadonlyArray<number> = [16, 32, 48];

export const LAPTOP_SCREEN = {
  width: 1440,
  height: 900,
  deviceScaleFactor: 1,
  mobile: false,
} as const;

const PNG_FORMAT = 'png';
const HTML_EXTENSION = '.html';
const CAPTURE_SCALE = 1;

export interface CapturePage {
  readonly route: string;
  readonly html: string;
  readonly width: number;
  readonly height: number;
}

const capturePage = (
  route: string,
  width: number,
  height: number,
): CapturePage => ({
  route,
  html: join(OUT_FOLDER, `${route}${HTML_EXTENSION}`),
  width,
  height,
});

export const SHARE_PAGE = capturePage('/meta-images/share', 1200, 630);

export const ICON_PAGE = capturePage('/meta-images/icon', 180, 180);

export const Step = {
  ...ChromeStep,
  Page: 'step 4, open the page',
  Box: 'step 5, check the box',
  Capture: 'step 6, capture the box',
  Icons: 'step 7, make the icons',
  Write: 'step 8, write the files',
} as const;
export type Step = (typeof Step)[keyof typeof Step];

const stopAt: (step: Step, message: string) => never = sharedStopAt;
const within: <Result>(
  step: Step,
  limitMs: number,
  work: Promise<Result>,
) => Promise<Result> = sharedWithin;

export const MetaImagesError = {
  NotAMeasure: 'the page did not return the measure of its box',
  NoImageData: 'Chrome returned no image data',
  NoBox: `the page has no element with ${META_IMAGE_ATTRIBUTE}`,
  NoHeadline: 'the box has no h1',
  FaceNotLoaded: 'the display face is not loaded',
  PictureNotShown: 'a picture of the box did not load',
} as const;
export type MetaImagesError =
  (typeof MetaImagesError)[keyof typeof MetaImagesError];

export const missingCapturePage = (path: string): string =>
  `${path} is missing: run ${MAKE_COMMAND}, which builds with ${FLAG_SETTING}.`;

export const wrongSize = (page: CapturePage, box: BoxMeasure): string =>
  `${page.route}: the box is ${formatCount(box.width)} by ${formatCount(box.height)}px, not ${formatCount(page.width)} by ${formatCount(page.height)}px`;

export const textTooHigh = (page: CapturePage, box: BoxMeasure): string =>
  `${page.route}: the text is ${formatCount(box.textHeight)}px high, higher than the ${formatCount(box.contentHeight)}px inside the padding of the box`;

export const boxUnderHeader = (page: CapturePage, box: BoxMeasure): string =>
  `${page.route}: the top of the box is at ${formatCount(box.y)}px, above the bottom of the header at ${formatCount(box.headerBottom)}px`;

export const pageProblem = (page: CapturePage, problem: string): string =>
  `${page.route}: ${problem}`;

export const filesNotRenamed = (
  left: ReadonlyArray<string>,
  message: string,
): string =>
  `these files keep their contents of before: ${left.join(', ')}. Run ${MAKE_COMMAND} again. ${message}`;

export const imagesWritten = (files: ReadonlyArray<string>): string =>
  `Wrote ${files.join(', ')}`;

export interface BoxMeasure {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly contentHeight: number;
  readonly textHeight: number;
  readonly headerBottom: number;
  readonly faceLoaded: boolean;
  readonly picturesShown: boolean;
  readonly text: string;
}

export interface Clip {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export type MeasureMiss =
  typeof MetaImagesError.NoBox | typeof MetaImagesError.NoHeadline;

const MEASURE_MISSES: ReadonlyArray<unknown> = [
  MetaImagesError.NoBox,
  MetaImagesError.NoHeadline,
];

const isMiss = (value: unknown): value is MeasureMiss =>
  MEASURE_MISSES.includes(value);

export interface MetaPage extends Stoppable {
  readonly open: (url: string) => Promise<void>;
  readonly measure: () => Promise<BoxMeasure | MeasureMiss>;
  readonly capture: (clip: Clip) => Promise<Uint8Array>;
}

export type RunParts = ChromeParts<MetaPage>;

export type RunOptions = ChromeRun;

export interface WrittenImages {
  readonly files: ReadonlyArray<string>;
}

export interface IcoImage {
  readonly size: number;
  readonly png: Uint8Array;
}

export const ICO_HEADER_BYTES = 6;
export const ICO_ENTRY_BYTES = 16;
const ICO_TYPE_ICON = 1;
const ICO_PLANES = 1;
const ICO_BITS_PER_PIXEL = 32;
const ICO_FULL_SIZE = 256;
const BYTE = 8;
const BYTE_MASK = 0xff;
const SHORT_BYTES = 2;
const LONG_BYTES = 4;

const littleEndian = (value: number, bytes: number): ReadonlyArray<number> =>
  Array.from(
    { length: bytes },
    (_byte, index) => Math.floor(value / 2 ** (BYTE * index)) & BYTE_MASK,
  );

const short = (value: number): ReadonlyArray<number> =>
  littleEndian(value, SHORT_BYTES);

const long = (value: number): ReadonlyArray<number> =>
  littleEndian(value, LONG_BYTES);

const sizeByte = (size: number): number => (size >= ICO_FULL_SIZE ? 0 : size);

export const icoOf = (images: ReadonlyArray<IcoImage>): Uint8Array => {
  const dataStart = ICO_HEADER_BYTES + ICO_ENTRY_BYTES * images.length;
  const offsets = images.map(
    (_image, index) =>
      dataStart +
      images
        .slice(0, index)
        .reduce((total, earlier) => total + earlier.png.byteLength, 0),
  );
  const header = [
    ...short(0),
    ...short(ICO_TYPE_ICON),
    ...short(images.length),
  ];
  const entries = images.flatMap((image, index) => [
    sizeByte(image.size),
    sizeByte(image.size),
    0,
    0,
    ...short(ICO_PLANES),
    ...short(ICO_BITS_PER_PIXEL),
    ...long(image.png.byteLength),
    ...long(offsets[index] ?? dataStart),
  ]);
  return Buffer.concat([
    Uint8Array.from([...header, ...entries]),
    ...images.map((image) => image.png),
  ]);
};

export const faviconPngs = (
  icon: Uint8Array,
): Promise<ReadonlyArray<IcoImage>> =>
  Promise.all(
    FAVICON_SIZES.map(async (size) => ({
      size,
      png: await sharp(icon).resize(size, size).ensureAlpha().png().toBuffer(),
    })),
  );

export const boxProblem = (
  page: CapturePage,
  box: BoxMeasure,
): string | undefined => {
  if (!box.faceLoaded) return pageProblem(page, MetaImagesError.FaceNotLoaded);
  if (!box.picturesShown)
    return pageProblem(page, MetaImagesError.PictureNotShown);
  if (box.width !== page.width || box.height !== page.height)
    return wrongSize(page, box);
  if (box.textHeight > box.contentHeight) return textTooHigh(page, box);
  if (box.y < box.headerBottom) return boxUnderHeader(page, box);
  return undefined;
};

interface Captured {
  readonly image: Uint8Array;
  readonly text: string;
}

const captureOf = async (
  options: RunOptions,
  server: PageServer,
  page: MetaPage,
  capturePage: CapturePage,
): Promise<Captured> => {
  const { timeLimitMs } = options;
  await within(
    Step.Page,
    timeLimitMs,
    page.open(`${server.origin}${capturePage.route}`),
  );
  const box = await within(Step.Box, timeLimitMs, page.measure());
  if (isMiss(box)) return stopAt(Step.Box, pageProblem(capturePage, box));
  const problem = boxProblem(capturePage, box);
  if (problem !== undefined) return stopAt(Step.Box, problem);
  const image = await within(
    Step.Capture,
    timeLimitMs,
    page.capture({ x: box.x, y: box.y, width: box.width, height: box.height }),
  );
  return { image, text: box.text };
};

const writeImages = (
  root: string,
  share: Captured,
  icon: Captured,
  favicon: Uint8Array,
): WrittenImages => {
  const files = [
    { path: SHARE_IMAGE, content: share.image },
    { path: FAVICON, content: favicon },
    { path: APPLE_ICON, content: icon.image },
    { path: SHARE_ALT, content: share.text },
  ];
  try {
    writeInOrder(root, files, filesNotRenamed);
    return { files: files.map((file) => file.path) };
  } catch (error) {
    return stopAt(Step.Write, messageOf(error));
  }
};

const captureAndWrite = async (
  options: RunOptions,
  server: PageServer,
  page: MetaPage,
): Promise<WrittenImages | RunProblem> => {
  const share = await captureOf(options, server, page, SHARE_PAGE);
  const icon = await captureOf(options, server, page, ICON_PAGE);
  const pngs = await within(
    Step.Icons,
    options.timeLimitMs,
    faviconPngs(icon.image),
  );
  return writeImages(options.root, share, icon, icoOf(pngs));
};

export const makeMetaImages = async (
  options: RunOptions,
  parts: RunParts,
): Promise<WrittenImages | RunProblem> => {
  const missing = [SHARE_PAGE, ICON_PAGE].find(
    (page) => !existsSync(join(options.root, page.html)),
  );
  if (missing !== undefined)
    return { problem: missingCapturePage(missing.html) };
  return withServerAndChrome(options, parts, (server, page) =>
    captureAndWrite(options, server, page),
  );
};

export const measureBox = async (
  attribute: string,
  noBox: MeasureMiss,
  noHeadline: MeasureMiss,
): Promise<BoxMeasure | MeasureMiss> => {
  const box = document.querySelector(`[${attribute}]`);
  if (box === null) return noBox;
  const headline = box.querySelector('h1');
  if (headline === null) return noHeadline;
  const shown = await Promise.all(
    Array.from(box.querySelectorAll('img'), (image) =>
      image.decode().then(
        () => true,
        () => false,
      ),
    ),
  );
  const rect = box.getBoundingClientRect();
  const { paddingTop, paddingBottom } = getComputedStyle(box);
  const parts = Array.from(box.children, (child) =>
    child.getBoundingClientRect(),
  );
  const top = Math.min(...parts.map((part) => part.top));
  const bottom = Math.max(...parts.map((part) => part.bottom));
  const unquoted = (family: string): string =>
    family.trim().replace(/^["']|["']$/g, '');
  const family = unquoted(
    getComputedStyle(headline).fontFamily.split(',')[0] ?? '',
  );
  return {
    x: rect.left + window.scrollX,
    y: rect.top + window.scrollY,
    width: rect.width,
    height: rect.height,
    contentHeight:
      rect.height - parseFloat(paddingTop) - parseFloat(paddingBottom),
    textHeight: bottom - top,
    headerBottom:
      document.querySelector('header')?.getBoundingClientRect().bottom ?? 0,
    faceLoaded: Array.from(document.fonts).some(
      (face) => unquoted(face.family) === family && face.status === 'loaded',
    ),
    picturesShown: shown.every(Boolean),
    text: headline.textContent ?? '',
  };
};

const MEASURE_NUMBERS: ReadonlyArray<keyof BoxMeasure> = [
  'x',
  'y',
  'width',
  'height',
  'contentHeight',
  'textHeight',
  'headerBottom',
];

const isMeasure = (value: unknown): value is BoxMeasure =>
  isMessage(value) &&
  MEASURE_NUMBERS.every((key) => typeof value[key] === 'number') &&
  typeof value.faceLoaded === 'boolean' &&
  typeof value.picturesShown === 'boolean' &&
  typeof value.text === 'string';

export const metaPageOf = (tab: ChromeTab): MetaPage => ({
  open: async (url) => {
    await tab.send(DevTools.EmulateScreen, LAPTOP_SCREEN);
    await openPage(tab, url, Media.Screen);
  },
  measure: async () => {
    const measured = await tab.evaluate(
      `(${measureBox.toString()})(${[
        META_IMAGE_ATTRIBUTE,
        MetaImagesError.NoBox,
        MetaImagesError.NoHeadline,
      ]
        .map((argument) => JSON.stringify(argument))
        .join(', ')})`,
    );
    if (isMiss(measured)) return measured;
    return isMeasure(measured) ? measured : fail(MetaImagesError.NotAMeasure);
  },
  capture: async (clip) => {
    const captured = await tab.send(DevTools.CaptureScreenshot, {
      format: PNG_FORMAT,
      clip: { ...clip, scale: CAPTURE_SCALE },
    });
    return typeof captured.data === 'string'
      ? Buffer.from(captured.data, BASE64)
      : fail(MetaImagesError.NoImageData);
  },
  stop: tab.stop,
});

const main = async (): Promise<ExitCode> => {
  const outcome = await makeMetaImages(
    {
      root: process.cwd(),
      chromePath: chromePathOf(process.env),
      timeLimitMs: STEP_TIME_LIMIT_MS,
    },
    {
      startServer: startFolderServer,
      startChrome: async (chromePath, userDataFolder, signal) =>
        metaPageOf(await startChrome(chromePath, userDataFolder, signal)),
    },
  );
  if ('problem' in outcome) {
    console.error(outcome.problem);
    return ExitCode.Failure;
  }
  console.log(imagesWritten(outcome.files));
  return ExitCode.Success;
};

if (import.meta.main) process.exit(await main());
