import { afterEach, describe, expect, it } from 'vitest';
import {
  decodedFragment,
  FocusMove,
  focusMoveOf,
  isBelowScreen,
  type LinkClick,
  sameDocumentHashOf,
  targetOf,
} from '../scroll-targets';

const VIEWPORT_HEIGHT = 900;
const PADDING = 64;
const ORIGIN = 'http://localhost:3000';
const HOME = { origin: ORIGIN, pathname: '/' };
const MIDDLE_BUTTON = 1;

const box = (top: number, bottom: number) => ({ top, bottom });

describe('isBelowScreen: a section fully below the screen gets an entrance (motion-foundation R-04)', () => {
  it.each([-200, 0, VIEWPORT_HEIGHT - 1])(
    'a section whose top is at %ipx is on the screen',
    (top) => {
      expect(isBelowScreen(top, VIEWPORT_HEIGHT)).toBe(false);
    },
  );

  it('a section whose top is at the bottom of the screen is below it', () => {
    expect(isBelowScreen(VIEWPORT_HEIGHT, VIEWPORT_HEIGHT)).toBe(true);
  });
});

describe('focusMoveOf: focus clear of the header (motion-foundation R-10)', () => {
  it.each([
    [
      'fully between the scroll padding and the bottom',
      box(PADDING, 900),
      FocusMove.Stay,
    ],
    ['in the middle of the screen', box(400, 444), FocusMove.Stay],
    ['under the header', box(20, 64), FocusMove.Centre],
    ['one pixel above the padding', box(PADDING - 1, 120), FocusMove.Centre],
    ['above the screen', box(-300, -256), FocusMove.Centre],
    ['below the screen', box(1200, 1244), FocusMove.Centre],
    ['one pixel past the bottom', box(860, 901), FocusMove.Centre],
    [
      'taller than the space below the padding, under the header',
      box(0, 2000),
      FocusMove.Top,
    ],
    [
      'taller than the space below the padding, below the screen',
      box(1000, 1837),
      FocusMove.Top,
    ],
    [
      'exactly as tall as the space below the padding, above it',
      box(-10, 826),
      FocusMove.Centre,
    ],
  ])('%s', (_name, element, move) => {
    expect(focusMoveOf(element, PADDING, VIEWPORT_HEIGHT)).toBe(move);
  });
});

describe('decodedFragment and targetOf: the target of a hash (motion-foundation R-08, R-09)', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  const page = (): HTMLElement => {
    document.body.innerHTML =
      '<div id="content"><section id="work"></section><section id="é"></section></div><header id="outside"></header>';
    return document.getElementById('content') as HTMLElement;
  };

  it.each([
    ['#work', 'work'],
    ['work', 'work'],
    ['#%C3%A9', 'é'],
    ['', null],
    ['#', null],
    ['#%E0', null],
  ])('%j decodes to %j', (hash, fragment) => {
    expect(decodedFragment(hash)).toBe(fragment);
  });

  it('finds an element of the content by its id, the encoded form too', () => {
    const content = page();
    expect(targetOf('#work', content)?.tagName).toBe('SECTION');
    expect(targetOf('#%C3%A9', content)?.id).toBe('é');
  });

  it.each([
    ['a hash with no target', '#contact'],
    ['a hash that does not decode', '#%E0'],
    ['no hash', ''],
    ['an element outside the content', '#outside'],
  ])('%s has no target', (_name, hash) => {
    expect(targetOf(hash, page())).toBeNull();
  });
});

describe('sameDocumentHashOf: the links that the hash-link listener takes (motion-foundation R-08)', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  const linkTo = (href: string): HTMLAnchorElement => {
    const link = document.createElement('a');
    link.setAttribute('href', href);
    link.innerHTML = '<span>Work</span>';
    document.body.append(link);
    return link;
  };

  const clickOn = (
    target: EventTarget | null,
    changes: Partial<LinkClick> = {},
  ): LinkClick => ({
    target,
    defaultPrevented: false,
    button: 0,
    altKey: false,
    ctrlKey: false,
    metaKey: false,
    shiftKey: false,
    ...changes,
  });

  it('takes a link with the path and a hash of the same page, and a click on a child of it', () => {
    const link = linkTo('/#work');
    expect(sameDocumentHashOf(clickOn(link), HOME)?.hash).toBe('#work');
    expect(
      sameDocumentHashOf(clickOn(link.firstElementChild), HOME)?.hash,
    ).toBe('#work');
  });

  it.each([
    ['a fragment only, such as the skip link', '#content', {}],
    ['a different path', '/resume#work', {}],
    ['the same path with no hash', '/', {}],
    ['another origin', 'https://example.com/#work', {}],
    ['the alt key', '/#work', { altKey: true }],
    ['the control key', '/#work', { ctrlKey: true }],
    ['the meta key', '/#work', { metaKey: true }],
    ['the shift key', '/#work', { shiftKey: true }],
    ['another button', '/#work', { button: MIDDLE_BUTTON }],
    ['a click that something prevented', '/#work', { defaultPrevented: true }],
  ])('does not take %s', (_name, href, changes) => {
    expect(sameDocumentHashOf(clickOn(linkTo(href), changes), HOME)).toBeNull();
  });

  it('does not take a click outside a link, or with no element target', () => {
    const paragraph = document.createElement('p');
    document.body.append(paragraph);
    expect(sameDocumentHashOf(clickOn(paragraph), HOME)).toBeNull();
    expect(sameDocumentHashOf(clickOn(document), HOME)).toBeNull();
    expect(sameDocumentHashOf(clickOn(null), HOME)).toBeNull();
  });

  it.each([
    ['a new tab', '_blank'],
    ['a named frame', 'preview'],
  ])('does not take a link that opens in %s', (_name, target) => {
    const link = linkTo('/#work');
    link.target = target;
    expect(sameDocumentHashOf(clickOn(link), HOME)).toBeNull();
  });

  it('takes a link whose target is _self', () => {
    const link = linkTo('/#work');
    link.target = '_self';
    expect(sameDocumentHashOf(clickOn(link), HOME)?.hash).toBe('#work');
  });

  it('does not take a download link, or an SVG link', () => {
    const download = linkTo('/#work');
    download.setAttribute('download', '');
    expect(sameDocumentHashOf(clickOn(download), HOME)).toBeNull();
    const svgLink = document.createElementNS('http://www.w3.org/2000/svg', 'a');
    svgLink.setAttribute('href', '/#work');
    document.body.append(svgLink);
    expect(() => sameDocumentHashOf(clickOn(svgLink), HOME)).not.toThrow();
    expect(sameDocumentHashOf(clickOn(svgLink), HOME)).toBeNull();
  });

  it('does not take a link with no href', () => {
    const link = document.createElement('a');
    document.body.append(link);
    expect(sameDocumentHashOf(clickOn(link), HOME)).toBeNull();
  });
});
