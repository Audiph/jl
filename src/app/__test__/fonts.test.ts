import { describe, expect, it, vi } from 'vitest';
import { localFontMock } from '../../__test__/helpers/local-font';

vi.mock('next/font/local', () => ({ default: localFontMock }));

const { archivo, plexMono } = await import('../fonts');
const callsAtImport = localFontMock.mock.calls.map(([options]) => options);

describe('the two fonts of the site (R-02)', () => {
  it('loads Archivo from its variable file, with the full weight and width ranges, then IBM Plex Mono Regular, one weight', () => {
    expect(callsAtImport).toEqual([
      {
        src: './fonts/archivo-latin-wdth-normal.woff2',
        weight: '100 900',
        variable: '--font-archivo',
        declarations: [{ prop: 'font-stretch', value: '62% 125%' }],
      },
      {
        src: './fonts/IBMPlexMono-Regular.woff2',
        weight: '400',
        variable: '--font-plex-mono',
      },
    ]);
  });

  it('exposes each font as the CSS variable that globals.css maps', () => {
    expect(archivo.variable).toBe('variable--font-archivo');
    expect(plexMono.variable).toBe('variable--font-plex-mono');
  });
});
