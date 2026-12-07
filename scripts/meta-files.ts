export const MetaFile = {
  ShareImage: 'opengraph-image.png',
  ShareAlt: 'opengraph-image.alt.txt',
  Favicon: 'favicon.ico',
  AppleIcon: 'apple-icon.png',
} as const;
export type MetaFile = (typeof MetaFile)[keyof typeof MetaFile];
