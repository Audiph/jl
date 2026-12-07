import { afterEach, describe, expect, it, vi } from 'vitest';
import { HeroText } from '../../src/copy.ts';
import { META_IMAGE_ATTRIBUTE } from '../../src/meta-images.ts';
import { measureBox, MetaImagesError } from '../make-meta-images.ts';

const HEADER_BOTTOM = 56;
const BOX_TOP = 56;
const BOX_WIDTH = 1200;
const BOX_HEIGHT = 630;
const HEADLINE_TOP = 150;
const HEADLINE_BOTTOM = 450;
const LINE_TOP = 474;
const LINE_BOTTOM = 490;
const FAMILY = 'archivo';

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

const PAGE = `<header id="header"></header><main><div ${META_IMAGE_ATTRIBUTE}="" id="box"><h1 id="headline">${HeroText.Headline}</h1><p id="line">13 words</p></div></main>`;

const RECTS: Readonly<Record<string, Rect>> = {
  header: rect(0, HEADER_BOTTOM),
  box: rect(BOX_TOP, BOX_TOP + BOX_HEIGHT),
  headline: rect(HEADLINE_TOP, HEADLINE_BOTTOM),
  line: rect(LINE_TOP, LINE_BOTTOM),
};

const pageWith = (
  html: string,
  faces: ReadonlyArray<FakeFace>,
  family = `"${FAMILY}", "archivo condensed fallback", sans-serif`,
): void => {
  document.body.innerHTML = html;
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
  vi.stubGlobal('getComputedStyle', () => ({ fontFamily: family }));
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

  it('gives the box, the height of its text from its children, the bottom of the header, the face and the headline', () => {
    pageWith(PAGE, [{ family: FAMILY, status: 'loaded' }]);
    expect(measure()).toEqual({
      x: 0,
      y: BOX_TOP,
      width: BOX_WIDTH,
      height: BOX_HEIGHT,
      textHeight: LINE_BOTTOM - HEADLINE_TOP,
      headerBottom: HEADER_BOTTOM,
      faceLoaded: true,
      text: HeroText.Headline,
    });
  });

  it('finds the face not loaded when the first family of the h1 is still loading, or is another family', () => {
    pageWith(PAGE, [{ family: FAMILY, status: 'loading' }]);
    expect(measure()).toEqual(expect.objectContaining({ faceLoaded: false }));
    pageWith(PAGE, [{ family: 'other', status: 'loaded' }]);
    expect(measure()).toEqual(expect.objectContaining({ faceLoaded: false }));
  });

  it('gives the miss of a page with no marked box, and of a box with no h1', () => {
    pageWith('<main><h1>a page</h1></main>', []);
    expect(measure()).toBe(MetaImagesError.NoBox);
    pageWith(
      `<main><div ${META_IMAGE_ATTRIBUTE}=""><p>jl</p></div></main>`,
      [],
    );
    expect(measure()).toBe(MetaImagesError.NoHeadline);
  });
});
