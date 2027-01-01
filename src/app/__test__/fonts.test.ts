import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { localFontMock } from '../../__test__/helpers/local-font';

vi.mock('next/font/local', () => ({ default: localFontMock }));

const { inter, plexMono } = await import('../fonts');
const callsAtImport = localFontMock.mock.calls.map(([options]) => options);
const stylesheet = readFileSync('src/app/globals.css', 'utf8');

enum Descriptor {
  Source = 'src',
  Size = 'size-adjust',
  Ascent = 'ascent-override',
  Descent = 'descent-override',
  LineGap = 'line-gap-override',
}

const ROBOTO_FACE = 'inter roboto fallback';
const INTER_ASCENT = 1984 / 2048;
const INTER_DESCENT = 494 / 2048;
const DECIMALS = 3;
const PERCENT = 100;

const faceIn = (css: string, family: string): string =>
  new RegExp(`@font-face \\{\\s*font-family: '${family}';([^}]*)\\}`).exec(
    css,
  )?.[1] ?? '';

const descriptorOf = (face: string, name: Descriptor): string =>
  new RegExp(`(?:^|\\s)${name}: ([^;]+);`).exec(face)?.[1] ?? '';

const shareOf = (face: string, name: Descriptor): number =>
  Number.parseFloat(descriptorOf(face, name)) / PERCENT;

describe('the two fonts of the site (R-02)', () => {
  it('loads Inter from its file with the weight axis only, with the full weight range and no width range (index-foundation R-05), then IBM Plex Mono Regular, one weight, with no generated fallback', () => {
    expect(callsAtImport).toEqual([
      {
        src: './fonts/inter-latin-wght-normal.woff2',
        weight: '100 900',
        variable: '--font-inter',
        fallback: [ROBOTO_FACE],
      },
      {
        src: './fonts/IBMPlexMono-Regular.woff2',
        weight: '400',
        variable: '--font-plex-mono',
        adjustFontFallback: false,
      },
    ]);
  });

  it('gives IBM Plex Mono no generated fallback, so its stack falls to the generic monospace and not to Arial (look-foundation R-14)', () => {
    const [interOptions, plexOptions] = callsAtImport;
    expect(plexOptions?.adjustFontFallback).toBe(false);
    expect(interOptions?.adjustFontFallback).toBeUndefined();
  });

  it('exposes each font as a CSS variable, and globals.css maps each variable to a family of the theme', () => {
    expect(inter.variable).toBe('variable--font-inter');
    expect(plexMono.variable).toBe('variable--font-plex-mono');
    expect(stylesheet).toContain('--font-sans: var(--font-inter), sans-serif;');
    expect(stylesheet).toContain(
      '--font-mono: var(--font-plex-mono), monospace;',
    );
    expect(callsAtImport.map((options) => options?.variable)).toEqual([
      '--font-inter',
      '--font-plex-mono',
    ]);
  });
});

describe('the fallback of Inter on a device with Roboto and no Arial', () => {
  const face = faceIn(stylesheet, ROBOTO_FACE);

  it('reads Roboto from the device by its full name and its PostScript name, and downloads nothing', () => {
    expect(descriptorOf(face, Descriptor.Source)).toBe(
      'local(Roboto), local(Roboto-Regular)',
    );
  });

  it('makes Roboto as wide as Inter', () => {
    expect(descriptorOf(face, Descriptor.Size)).toBe('107.51%');
  });

  it('has the ascent and the descent of Inter after the change of its size, and no line gap', () => {
    const size = shareOf(face, Descriptor.Size);
    expect(size * shareOf(face, Descriptor.Ascent)).toBeCloseTo(
      INTER_ASCENT,
      DECIMALS,
    );
    expect(size * shareOf(face, Descriptor.Descent)).toBeCloseTo(
      INTER_DESCENT,
      DECIMALS,
    );
    expect(shareOf(face, Descriptor.LineGap)).toBe(0);
  });

  it('comes after the fallback that next/font makes from Arial, so a device with Arial does not change', () => {
    const [interOptions] = callsAtImport;
    expect(interOptions?.adjustFontFallback).toBeUndefined();
    expect(interOptions?.fallback).toEqual([ROBOTO_FACE]);
  });
});
