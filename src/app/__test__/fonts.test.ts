import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { localFontMock } from '../../__test__/helpers/local-font';

vi.mock('next/font/local', () => ({ default: localFontMock }));

const { archivo, plexMono } = await import('../fonts');
const callsAtImport = localFontMock.mock.calls.map(([options]) => options);

describe('the two fonts of the site (R-02)', () => {
  it('loads Archivo from its file with the weight axis only, with the full weight range and no width range (look-foundation D5), then IBM Plex Mono Regular, one weight, with no generated fallback', () => {
    expect(callsAtImport).toEqual([
      {
        src: './fonts/archivo-latin-wght-normal.woff2',
        weight: '100 900',
        variable: '--font-archivo',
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
    const [archivoOptions, plexOptions] = callsAtImport;
    expect(plexOptions?.adjustFontFallback).toBe(false);
    expect(archivoOptions?.adjustFontFallback).toBeUndefined();
  });

  it('exposes each font as a CSS variable, and globals.css maps each variable to a family of the theme', () => {
    const stylesheet = readFileSync('src/app/globals.css', 'utf8');
    expect(archivo.variable).toBe('variable--font-archivo');
    expect(plexMono.variable).toBe('variable--font-plex-mono');
    expect(stylesheet).toContain(
      '--font-sans: var(--font-archivo), sans-serif;',
    );
    expect(stylesheet).toContain(
      '--font-mono: var(--font-plex-mono), monospace;',
    );
    expect(callsAtImport.map((options) => options?.variable)).toEqual([
      '--font-archivo',
      '--font-plex-mono',
    ]);
  });
});
