import { randomBytes } from 'node:crypto';
import sharp, { type Sharp } from 'sharp';

const CHANNELS = 3;
const PAPER = { r: 249, g: 250, b: 252 };

export const plainImage = (width: number, height: number): Sharp =>
  sharp({ create: { width, height, channels: CHANNELS, background: PAPER } });

export const noiseImage = (width: number, height: number): Sharp =>
  sharp(randomBytes(width * height * CHANNELS), {
    raw: { width, height, channels: CHANNELS },
  });
