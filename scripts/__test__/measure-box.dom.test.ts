import { afterEach, describe, expect, it, vi } from 'vitest';
import { HeroText } from '../../src/copy.ts';
import { META_IMAGE_ATTRIBUTE } from '../../src/meta-images.ts';
import { measureBox, MetaImagesError } from '../make-meta-images.ts';

const HEADER_BOTTOM = 56;
const BOX_TOP = 56;
const BOX_WIDTH = 1200;
const BOX_HEIGHT = 630;
const PADDING = 80;
const PERSON_TOP = 136;
const PERSON_BOTTOM = 280;
const HEADLINE_TOP = 462;
const HEADLINE_BOTTOM = 606;
const FAMILY = 'inter';

interface Rect {
  readonly top: number;
  readonly bottom: number;
  readonly left: number;
  readonly width: number;
  readonly height: number;
}

interface FakeFace {
  readonly family: string;
  readonly status: string;
}

const rect = (top: number, bottom: number, width = BOX_WIDTH): Rect => ({
  top,
  bottom,
  left: 0,
  width,
  height: bottom - top,
});

const PAGE = `<header id="header"></header><main><div ${META_IMAGE_ATTRIBUTE}="" id="box"><div id="person"><img alt="" /><p>a name</p></div><h1 id="headline">${HeroText.Headline}</h1></div></main>`;

const RECTS: Readonly<Record<string, Rect>> = {
  header: rect(0, HEADER_BOTTOM),
  box: rect(BOX_TOP, BOX_TOP + BOX_HEIGHT),
  person: rect(PERSON_TOP, PERSON_BOTTOM),
  headline: rect(HEADLINE_TOP, HEADLINE_BOTTOM),
};

const pageWith = (
  html: string,
  faces: ReadonlyArray<FakeFace>,
  decode: () => Promise<void> = () => Promise.resolve(),
): void => {
  document.body.innerHTML = html;
  document
    .querySelectorAll('img')
    .forEach((image) => Object.assign(image, { decode }));
  Object.entries(RECTS).forEach(([id, box]) => {
    const element = document.getElementById(id);
    if (element !== null)
      vi.spyOn(element, 'getBoundingClientRect').mockReturnValue(
        DOMRect.fromRect({
          x: box.left,
          y: box.top,
          width: box.width,
          height: box.height,
        }),
      );
  });
  Object.defineProperty(document, 'fonts', {
    value: faces,
    configurable: true,
  });
  vi.stubGlobal('getComputedStyle', () => ({
    fontFamily: `"${FAMILY}", "inter fallback", sans-serif`,
    paddingTop: `${PADDING}px`,
    paddingBottom: `${PADDING}px`,
  }));
};

const measure = () =>
  measureBox(
    META_IMAGE_ATTRIBUTE,
    MetaImagesError.NoBox,
    MetaImagesError.NoHeadline,
  );

describe('the measure of the marked box, in the page (R-08, step 5)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('gives the box, the space inside its padding, the height of its text from its children, the bottom of the header, the face, the picture and the headline', async () => {
    pageWith(PAGE, [{ family: FAMILY, status: 'loaded' }]);
    expect(await measure()).toEqual({
      x: 0,
      y: BOX_TOP,
      width: BOX_WIDTH,
      height: BOX_HEIGHT,
      contentHeight: BOX_HEIGHT - PADDING - PADDING,
      textHeight: HEADLINE_BOTTOM - PERSON_TOP,
      headerBottom: HEADER_BOTTOM,
      faceLoaded: true,
      picturesShown: true,
      text: HeroText.Headline,
    });
  });

  it('finds the face not loaded when the first family of the h1 is still loading, or is another family', async () => {
    pageWith(PAGE, [{ family: FAMILY, status: 'loading' }]);
    expect(await measure()).toEqual(
      expect.objectContaining({ faceLoaded: false }),
    );
    pageWith(PAGE, [{ family: 'other', status: 'loaded' }]);
    expect(await measure()).toEqual(
      expect.objectContaining({ faceLoaded: false }),
    );
  });

  it('finds a picture that did not load or decode', async () => {
    pageWith(PAGE, [{ family: FAMILY, status: 'loaded' }], () =>
      Promise.reject(new Error('the source image cannot be decoded')),
    );
    expect(await measure()).toEqual(
      expect.objectContaining({ faceLoaded: true, picturesShown: false }),
    );
  });

  it('gives the miss of a page with no marked box, and of a box with no h1', async () => {
    pageWith('<main><h1>a page</h1></main>', []);
    expect(await measure()).toBe(MetaImagesError.NoBox);
    pageWith(
      `<main><div ${META_IMAGE_ATTRIBUTE}=""><p>jl</p></div></main>`,
      [],
    );
    expect(await measure()).toBe(MetaImagesError.NoHeadline);
  });
});
