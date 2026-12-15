import localFont from 'next/font/local';

export const archivo = localFont({
  src: './fonts/archivo-latin-wght-normal.woff2',
  weight: '100 900',
  variable: '--font-archivo',
});

export const plexMono = localFont({
  src: './fonts/IBMPlexMono-Regular.woff2',
  weight: '400',
  variable: '--font-plex-mono',
  adjustFontFallback: false,
});
