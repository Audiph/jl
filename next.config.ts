import type { NextConfig } from 'next';

const YEAR_AND_MONTH_LENGTH = 7;

const nextConfig: NextConfig = {
  output: 'export',
  images: { unoptimized: true },
  env: {
    BUILD_MONTH: new Date().toISOString().slice(0, YEAR_AND_MONTH_LENGTH),
  },
};

export default nextConfig;
