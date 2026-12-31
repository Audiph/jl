import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { describe, expect, it, vi } from 'vitest';
import { HeroText } from '../../src/copy.ts';
import {
  DevTools,
  missingChrome,
  stepStopped,
  timedOut,
  STEP_TIME_LIMIT_MS,
} from '../local-chrome.ts';
import {
  APPLE_ICON,
  type BoxMeasure,
  boxProblem,
  boxUnderHeader,
  type CapturePage,
  FAVICON,
  faviconPngs,
  ICO_ENTRY_BYTES,
  ICO_HEADER_BYTES,
  filesNotRenamed,
  ICON_PAGE,
  icoOf,
  LAPTOP_SCREEN,
  MetaImagesError,
  type MeasureMiss,
  type MetaPage,
  makeMetaImages,
  metaPageOf,
  missingCapturePage,
  pageProblem,
  type RunOptions,
  type RunParts,
  SHARE_ALT,
  SHARE_IMAGE,
  SHARE_PAGE,
  Step,
  textTooHigh,
  wrongSize,
} from '../make-meta-images.ts';
import {
  LOCAL_ORIGIN,
  methodsOf,
  never,
  SESSION_ID,
  SHORT_LIMIT_MS,
  tabAnswering,
  temporaryFilesIn,
} from './helpers/chrome.ts';
import { filesIn, folderWith } from './helpers/files.ts';
import { icoEntries, RGBA_CHANNELS } from './helpers/ico.ts';
import { plainImage } from './helpers/images.ts';

const FOLDER_PREFIX = 'jl-meta-images-';
const PAGE_HTML = '<html><body><main>a capture page</main></body></html>';
const HEADER_BOTTOM = 56;
const OLD = 'the file of the run before';
const PROTOCOL_ERROR = 'Page.captureScreenshot failed: Unable to capture';
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47];
const HALF = 2;
const PADDING = 20;

const FOUR_FILES = [SHARE_IMAGE, FAVICON, APPLE_ICON, SHARE_ALT];

const sharePng = await plainImage(SHARE_PAGE.width, SHARE_PAGE.height)
  .png()
  .toBuffer();
const iconPng = await plainImage(ICON_PAGE.width, ICON_PAGE.height)
  .png()
  .toBuffer();

const measureOf = (
  page: CapturePage,
  changes: Partial<BoxMeasure> = {},
): BoxMeasure => ({
  x: 0,
  y: HEADER_BOTTOM,
  width: page.width,
  height: page.height,
  contentHeight: page.height - PADDING,
  textHeight: page.height / HALF,
  headerBottom: HEADER_BOTTOM,
  faceLoaded: true,
  picturesShown: true,
  text: page === SHARE_PAGE ? HeroText.Headline : 'jl',
  ...changes,
});

interface Fakes {
  readonly parts: RunParts;
  readonly opened: () => ReadonlyArray<string>;
  readonly chromeStop: ReturnType<typeof vi.fn>;
  readonly serverStop: ReturnType<typeof vi.fn>;
}

const fakesWith = (
  page: Partial<MetaPage> = {},
  measures: Readonly<Record<string, BoxMeasure | MeasureMiss>> = {},
): Fakes => {
  const serverStop = vi.fn(() => Promise.resolve());
  const chromeStop = vi.fn(() => Promise.resolve());
  const open = vi.fn((_url: string) => Promise.resolve());
  const lastRoute = (): string =>
    (open.mock.calls.at(-1)?.[0] ?? '').slice(LOCAL_ORIGIN.length);
  const measured = (route: string): BoxMeasure | MeasureMiss =>
    measures[route] ??
    measureOf(route === SHARE_PAGE.route ? SHARE_PAGE : ICON_PAGE);
  return {
    parts: {
      startServer: () =>
        Promise.resolve({ origin: LOCAL_ORIGIN, stop: serverStop }),
      startChrome: () =>
        Promise.resolve({
          open,
          measure: () => Promise.resolve(measured(lastRoute())),
          capture: () =>
            Promise.resolve(
              lastRoute() === SHARE_PAGE.route ? sharePng : iconPng,
            ),
          stop: chromeStop,
          ...page,
        }),
    },
    opened: () => open.mock.calls.map(([url]) => url),
    chromeStop,
    serverStop,
  };
};

const builtRoot = (): string =>
  folderWith(FOLDER_PREFIX, {
    [SHARE_PAGE.html]: PAGE_HTML,
    [ICON_PAGE.html]: PAGE_HTML,
    ...Object.fromEntries(FOUR_FILES.map((path) => [path, OLD])),
  });

const optionsFor = (
  root: string,
  changes: Partial<RunOptions> = {},
): RunOptions => ({
  root,
  chromePath: process.execPath,
  timeLimitMs: STEP_TIME_LIMIT_MS,
  ...changes,
});

const run = (root: string, fakes: Fakes, changes: Partial<RunOptions> = {}) =>
  makeMetaImages(optionsFor(root, changes), fakes.parts);

const expectNothingChanged = (root: string): void => {
  expect(
    FOUR_FILES.map((path) => readFileSync(join(root, path), 'utf8')),
  ).toEqual(FOUR_FILES.map(() => OLD));
  expect(temporaryFilesIn(root)).toEqual([]);
};

const stoppedAtBox = async (
  measures: Readonly<Record<string, BoxMeasure | MeasureMiss>>,
): Promise<string> => {
  const root = builtRoot();
  const fakes = fakesWith({}, measures);
  const outcome = await run(root, fakes);
  expectNothingChanged(root);
  expect(fakes.chromeStop).toHaveBeenCalledOnce();
  expect(fakes.serverStop).toHaveBeenCalledOnce();
  return 'problem' in outcome ? outcome.problem : '';
};

describe('make-meta-images: a good run (R-08)', () => {
  it('writes the four files in src/app, the alt text the text of the headline, and leaves no .tmp file', async () => {
    const root = builtRoot();
    const fakes = fakesWith();
    expect(await run(root, fakes)).toEqual({ files: FOUR_FILES });
    expect(readFileSync(join(root, SHARE_IMAGE))).toEqual(sharePng);
    expect(readFileSync(join(root, APPLE_ICON))).toEqual(iconPng);
    expect(readFileSync(join(root, SHARE_ALT), 'utf8')).toBe(HeroText.Headline);
    expect(
      icoEntries(readFileSync(join(root, FAVICON))).map((entry) => entry.size),
    ).toEqual([16, 32, 48]);
    expect(temporaryFilesIn(root)).toEqual([]);
    expect(fakes.chromeStop).toHaveBeenCalledOnce();
    expect(fakes.serverStop).toHaveBeenCalledOnce();
  });

  it('opens the share page, then the icon page, on the local server', async () => {
    const fakes = fakesWith();
    await run(builtRoot(), fakes);
    expect(fakes.opened()).toEqual([
      `${LOCAL_ORIGIN}/meta-images/share`,
      `${LOCAL_ORIGIN}/meta-images/icon`,
    ]);
  });

  it('writes the files in src/app, with no other file', async () => {
    const root = folderWith(FOLDER_PREFIX, {
      [SHARE_PAGE.html]: PAGE_HTML,
      [ICON_PAGE.html]: PAGE_HTML,
    });
    expect(await run(root, fakesWith())).toEqual({ files: FOUR_FILES });
    expect(filesIn(root).map((path) => path.slice(root.length + 1))).toEqual(
      [
        ICON_PAGE.html,
        SHARE_PAGE.html,
        APPLE_ICON,
        FAVICON,
        SHARE_ALT,
        SHARE_IMAGE,
      ].toSorted(),
    );
    expect(FOUR_FILES).toEqual([
      'src/app/opengraph-image.png',
      'src/app/favicon.ico',
      'src/app/apple-icon.png',
      'src/app/opengraph-image.alt.txt',
    ]);
  });
});

describe('make-meta-images: the checks before it starts (R-08)', () => {
  it.each([SHARE_PAGE, ICON_PAGE])(
    'stops with the name of the page $html when it is missing, and starts nothing',
    async (page) => {
      const root = builtRoot();
      rmSync(join(root, page.html));
      const fakes = fakesWith();
      expect(await run(root, fakes)).toEqual({
        problem: missingCapturePage(page.html),
      });
      expect(fakes.opened()).toEqual([]);
      expectNothingChanged(root);
      expect(missingCapturePage(page.html)).toContain('npm run meta:images');
    },
  );

  it('stops with the path and CHROME_PATH when Chrome is not at its path, and changes nothing', async () => {
    const root = builtRoot();
    const chromePath = join(root, 'no-chrome');
    const fakes = fakesWith();
    expect(await run(root, fakes, { chromePath })).toEqual({
      problem: missingChrome(chromePath),
    });
    expect(fakes.opened()).toEqual([]);
    expectNothingChanged(root);
  });
});

describe('make-meta-images: a box that is not right (R-08)', () => {
  it('stops when the display face is not loaded', async () => {
    expect(
      await stoppedAtBox({
        [SHARE_PAGE.route]: measureOf(SHARE_PAGE, { faceLoaded: false }),
      }),
    ).toBe(
      stepStopped(
        Step.Box,
        pageProblem(SHARE_PAGE, MetaImagesError.FaceNotLoaded),
      ),
    );
  });

  it('stops when the share box is 1199 by 630', async () => {
    const box = measureOf(SHARE_PAGE, { width: 1199 });
    expect(await stoppedAtBox({ [SHARE_PAGE.route]: box })).toBe(
      stepStopped(Step.Box, wrongSize(SHARE_PAGE, box)),
    );
    expect(wrongSize(SHARE_PAGE, box)).toContain(
      'the box is 1,199 by 630px, not 1,200 by 630px',
    );
  });

  it('stops when the icon box is not 180 by 180', async () => {
    const box = measureOf(ICON_PAGE, { height: 179 });
    expect(await stoppedAtBox({ [ICON_PAGE.route]: box })).toBe(
      stepStopped(Step.Box, wrongSize(ICON_PAGE, box)),
    );
  });

  it('stops when a picture of the share box did not load', async () => {
    expect(
      await stoppedAtBox({
        [SHARE_PAGE.route]: measureOf(SHARE_PAGE, { picturesShown: false }),
      }),
    ).toBe(
      stepStopped(
        Step.Box,
        pageProblem(SHARE_PAGE, MetaImagesError.PictureNotShown),
      ),
    );
  });

  it('stops when the text is higher than the space inside the padding, and lower than the box', async () => {
    const box = measureOf(SHARE_PAGE, { textHeight: 611 });
    expect(await stoppedAtBox({ [SHARE_PAGE.route]: box })).toBe(
      stepStopped(Step.Box, textTooHigh(SHARE_PAGE, box)),
    );
  });

  it('stops when the top of the box is above the bottom of the header', async () => {
    const box = measureOf(ICON_PAGE, { y: HEADER_BOTTOM - 1 });
    expect(await stoppedAtBox({ [ICON_PAGE.route]: box })).toBe(
      stepStopped(Step.Box, boxUnderHeader(ICON_PAGE, box)),
    );
  });

  it('stops when the page has no marked box', async () => {
    expect(
      await stoppedAtBox({ [SHARE_PAGE.route]: MetaImagesError.NoBox }),
    ).toBe(
      stepStopped(Step.Box, pageProblem(SHARE_PAGE, MetaImagesError.NoBox)),
    );
  });

  it('stops with its own cause when the box has no h1', async () => {
    expect(
      await stoppedAtBox({ [ICON_PAGE.route]: MetaImagesError.NoHeadline }),
    ).toBe(
      stepStopped(Step.Box, pageProblem(ICON_PAGE, MetaImagesError.NoHeadline)),
    );
  });

  it('passes a box with its dimensions, its text inside it and its top on the header', () => {
    expect(boxProblem(SHARE_PAGE, measureOf(SHARE_PAGE))).toBeUndefined();
    expect(
      boxProblem(
        ICON_PAGE,
        measureOf(ICON_PAGE, { textHeight: ICON_PAGE.height - PADDING }),
      ),
    ).toBeUndefined();
  });
});

describe('make-meta-images: a step that fails (R-08)', () => {
  it('stops with the name of step 4 when it goes past the time limit of 10ms', async () => {
    const root = builtRoot();
    const fakes = fakesWith({ open: never });
    expect(await run(root, fakes, { timeLimitMs: SHORT_LIMIT_MS })).toEqual({
      problem: stepStopped(Step.Page, timedOut(SHORT_LIMIT_MS)),
    });
    expectNothingChanged(root);
    expect(fakes.chromeStop).toHaveBeenCalledOnce();
  });

  it('stops with the step and the error when Chrome returns a protocol error', async () => {
    const root = builtRoot();
    const fakes = fakesWith({
      capture: () => Promise.reject(new Error(PROTOCOL_ERROR)),
    });
    expect(await run(root, fakes)).toEqual({
      problem: stepStopped(Step.Capture, PROTOCOL_ERROR),
    });
    expectNothingChanged(root);
  });

  it('stops at step 7 when the icon capture is not an image', async () => {
    const root = builtRoot();
    const fakes = fakesWith({
      capture: () => Promise.resolve(new TextEncoder().encode('not a png')),
    });
    const outcome = await run(root, fakes);
    expect('problem' in outcome && outcome.problem).toMatch(
      new RegExp(`^${Step.Icons}: `),
    );
    expectNothingChanged(root);
  });

  it('names the three files it did not rename when the second rename fails: the first is new, the alt text is old, and no .tmp file stays', async () => {
    const root = builtRoot();
    const blocked = join(root, FAVICON);
    rmSync(blocked);
    mkdirSync(blocked);
    writeFileSync(join(blocked, 'blocker'), '');
    const outcome = await run(root, fakesWith());
    const problem = 'problem' in outcome ? outcome.problem : '';
    expect(
      problem.startsWith(
        `${Step.Write}: ${filesNotRenamed([FAVICON, APPLE_ICON, SHARE_ALT], '')}`,
      ),
    ).toBe(true);
    expect(problem).toContain('npm run meta:images again');
    expect(readFileSync(join(root, SHARE_IMAGE))).toEqual(sharePng);
    expect(readFileSync(join(root, APPLE_ICON), 'utf8')).toBe(OLD);
    expect(readFileSync(join(root, SHARE_ALT), 'utf8')).toBe(OLD);
    expect(temporaryFilesIn(root)).toEqual([]);
  });
});

describe('the ICO file (R-05)', () => {
  it('holds three entries, each with its size, its length and its offset, then the images in sequence', () => {
    const images = [
      { size: 16, png: new Uint8Array([1, 2, 3]) },
      { size: 32, png: new Uint8Array([4, 5]) },
      { size: 48, png: new Uint8Array([6]) },
    ];
    const ico = icoOf(images);
    const view = Buffer.from(ico);
    expect([view.readUInt16LE(0), view.readUInt16LE(2)]).toEqual([0, 1]);
    const dataStart = ICO_HEADER_BYTES + ICO_ENTRY_BYTES * images.length;
    expect(icoEntries(ico)).toEqual([
      { size: 16, bytes: 3, offset: dataStart },
      { size: 32, bytes: 2, offset: dataStart + 3 },
      { size: 48, bytes: 1, offset: dataStart + 5 },
    ]);
    expect([...ico.slice(dataStart)]).toEqual([1, 2, 3, 4, 5, 6]);
    const firstEntry = ICO_HEADER_BYTES;
    expect([
      view.readUInt16LE(firstEntry + 4),
      view.readUInt16LE(firstEntry + 6),
    ]).toEqual([1, 32]);
  });

  it('writes 0 for an image of 256px, as the format asks', () => {
    expect(
      icoEntries(icoOf([{ size: 256, png: new Uint8Array([1]) }]))[0]?.size,
    ).toBe(0);
  });

  it('makes RGBA PNG images of 16, 32 and 48px from the capture of 180px, which Turbopack needs', async () => {
    const pngs = await faviconPngs(iconPng);
    const metadata = await Promise.all(
      pngs.map((image) => sharp(image.png).metadata()),
    );
    expect(
      metadata.map(({ format, width, height, channels }) => [
        format,
        width,
        height,
        channels,
      ]),
    ).toEqual([16, 32, 48].map((size) => ['png', size, size, RGBA_CHANNELS]));
    expect(pngs.map((image) => [...image.png.slice(0, 4)])).toEqual(
      pngs.map(() => PNG_SIGNATURE),
    );
  });
});

describe('the capture page in Chrome (steps 4 to 6)', () => {
  it('sets the laptop screen at a device scale of 1, then opens the page on the screen with reduced motion', async () => {
    const tab = tabAnswering({});
    await metaPageOf(tab).open('http://x/');
    expect(methodsOf(tab)).toEqual([
      DevTools.EmulateScreen,
      DevTools.EnablePage,
      DevTools.EmulateMedia,
      DevTools.Navigate,
      DevTools.Evaluate,
    ]);
    expect(tab.calls()[0]).toEqual([
      DevTools.EmulateScreen,
      { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false },
      SESSION_ID,
    ]);
    expect(LAPTOP_SCREEN.deviceScaleFactor).toBe(1);
  });

  it('gives the measure or the miss the page returns, and stops on anything else', async () => {
    const box = measureOf(SHARE_PAGE);
    expect(
      await metaPageOf(
        tabAnswering({ [DevTools.Evaluate]: { result: { value: box } } }),
      ).measure(),
    ).toEqual(box);
    expect(
      await metaPageOf(
        tabAnswering({
          [DevTools.Evaluate]: {
            result: { value: MetaImagesError.NoHeadline },
          },
        }),
      ).measure(),
    ).toBe(MetaImagesError.NoHeadline);
    await expect(
      metaPageOf(
        tabAnswering({
          [DevTools.Evaluate]: { result: { value: { ...box, x: '0' } } },
        }),
      ).measure(),
    ).rejects.toThrow(MetaImagesError.NotAMeasure);
  });

  it('captures the clip as a PNG at a scale of 1, and stops when Chrome returns no data', async () => {
    const tab = tabAnswering({
      [DevTools.CaptureScreenshot]: {
        data: Buffer.from('png').toString('base64'),
      },
    });
    const clip = {
      x: 0,
      y: HEADER_BOTTOM,
      width: ICON_PAGE.width,
      height: ICON_PAGE.height,
    };
    expect(new TextDecoder().decode(await metaPageOf(tab).capture(clip))).toBe(
      'png',
    );
    expect(tab.calls()).toEqual([
      [
        DevTools.CaptureScreenshot,
        { format: 'png', clip: { ...clip, scale: 1 } },
        SESSION_ID,
      ],
    ]);
    await expect(metaPageOf(tabAnswering({})).capture(clip)).rejects.toThrow(
      MetaImagesError.NoImageData,
    );
  });
});
