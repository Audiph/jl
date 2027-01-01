import localFont from 'next/font/local';

export const inter = localFont({
  src: './fonts/inter-latin-wght-normal.woff2',
  weight: '100 900',
  variable: '--font-inter',
  fallback: ['inter roboto fallback'],
});

export const plexMono = localFont({
  src: './fonts/IBMPlexMono-Regular.woff2',
  weight: '400',
  variable: '--font-plex-mono',
  adjustFontFallback: false,
});
