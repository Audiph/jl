import type { NextConfig } from 'next';

const YEAR_AND_MONTH_LENGTH = 7;
const META_IMAGES_FLAG = 'JL_META_IMAGES';
const FLAG_ON = '1';
const PAGE_EXTENSIONS: ReadonlyArray<string> = ['tsx', 'ts'];
const CAPTURE_PAGE_EXTENSION = 'meta.tsx';

export const pageExtensionsFor = (
  flag: string | undefined,
): ReadonlyArray<string> =>
  flag === FLAG_ON
    ? [...PAGE_EXTENSIONS, CAPTURE_PAGE_EXTENSION]
    : PAGE_EXTENSIONS;

const nextConfig: NextConfig = {
  output: 'export',
  images: { unoptimized: true },
  pageExtensions: [...pageExtensionsFor(process.env[META_IMAGES_FLAG])],
  env: {
    BUILD_MONTH: new Date().toISOString().slice(0, YEAR_AND_MONTH_LENGTH),
  },
};

export default nextConfig;
