export interface Oklch {
  readonly lightness: number;
  readonly chroma: number;
  readonly hue: number;
}

export type Vector = readonly [number, number, number];
type Matrix = readonly [Vector, Vector, Vector];

const OKLAB_TO_CONE_ROOTS: Matrix = [
  [1, 0.3963377774, 0.2158037573],
  [1, -0.1055613458, -0.0638541728],
  [1, -0.0894841775, -1.291485548],
];

const CONES_TO_LINEAR_SRGB: Matrix = [
  [4.0767416621, -3.3077115913, 0.2309699292],
  [-1.2684380046, 2.6097574011, -0.3413193965],
  [-0.0041960863, -0.7034186147, 1.707614701],
];

const LUMINANCE_WEIGHTS: Vector = [0.2126, 0.7152, 0.0722];
const DEGREES_IN_A_HALF_TURN = 180;
const CUBE = 3;
const LINEAR_LIMIT = 0.0031308;
const LINEAR_SLOPE = 12.92;
const GAMMA = 2.4;
const GAMMA_SCALE = 1.055;
const GAMMA_OFFSET = 0.055;
const CHANNEL_MAX = 255;
const HEX_RADIX = 16;
const HEX_DIGITS = 2;
const CONTRAST_FLARE = 0.05;
const ENCODED_LIMIT = 0.04045;
const OKLCH_VALUE = /^oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\)$/;

const dot = (row: Vector, vector: Vector): number =>
  row.reduce((sum, weight, index) => sum + weight * (vector[index] ?? 0), 0);

const times = (matrix: Matrix, vector: Vector): Vector => [
  dot(matrix[0], vector),
  dot(matrix[1], vector),
  dot(matrix[2], vector),
];

const clamp = (channel: number): number => Math.min(1, Math.max(0, channel));

export const parseOklch = (value: string): Oklch => {
  const match = OKLCH_VALUE.exec(value.trim());
  if (!match) throw new Error(`not an oklch() value: ${value}`);
  const [, lightness = '', chroma = '', hue = ''] = match;
  return {
    lightness: Number(lightness),
    chroma: Number(chroma),
    hue: Number(hue),
  };
};

export const toLinearSrgb = (colour: Oklch): Vector => {
  const radians = (colour.hue * Math.PI) / DEGREES_IN_A_HALF_TURN;
  const lab: Vector = [
    colour.lightness,
    colour.chroma * Math.cos(radians),
    colour.chroma * Math.sin(radians),
  ];
  const [long, medium, short] = times(OKLAB_TO_CONE_ROOTS, lab);
  const cones: Vector = [long ** CUBE, medium ** CUBE, short ** CUBE];
  const [red, green, blue] = times(CONES_TO_LINEAR_SRGB, cones);
  return [clamp(red), clamp(green), clamp(blue)];
};

const encode = (channel: number): number =>
  channel <= LINEAR_LIMIT
    ? LINEAR_SLOPE * channel
    : GAMMA_SCALE * channel ** (1 / GAMMA) - GAMMA_OFFSET;

const decode = (channel: number): number =>
  channel <= ENCODED_LIMIT
    ? channel / LINEAR_SLOPE
    : ((channel + GAMMA_OFFSET) / GAMMA_SCALE) ** GAMMA;

export const BLACK: Vector = [0, 0, 0];

export const toSrgb = (colour: Oklch): Vector => {
  const [red, green, blue] = toLinearSrgb(colour);
  return [encode(red), encode(green), encode(blue)];
};

export const over = (top: Vector, alpha: number, bottom: Vector): Vector => [
  alpha * top[0] + (1 - alpha) * bottom[0],
  alpha * top[1] + (1 - alpha) * bottom[1],
  alpha * top[2] + (1 - alpha) * bottom[2],
];

const srgbLuminance = (colour: Vector): number =>
  dot(LUMINANCE_WEIGHTS, [
    decode(colour[0]),
    decode(colour[1]),
    decode(colour[2]),
  ]);

const ratioOfLuminances = (first: number, second: number): number => {
  const [lighter, darker] = [first, second].toSorted(
    (left, right) => right - left,
  );
  return ((lighter ?? 0) + CONTRAST_FLARE) / ((darker ?? 0) + CONTRAST_FLARE);
};

export const srgbContrastRatio = (first: Vector, second: Vector): number =>
  ratioOfLuminances(srgbLuminance(first), srgbLuminance(second));

export const toHex = (colour: Oklch): string =>
  `#${toLinearSrgb(colour)
    .map((channel) =>
      Math.round(encode(channel) * CHANNEL_MAX)
        .toString(HEX_RADIX)
        .padStart(HEX_DIGITS, '0'),
    )
    .join('')}`;

const luminance = (colour: Oklch): number =>
  dot(LUMINANCE_WEIGHTS, toLinearSrgb(colour));

export const contrastRatio = (first: Oklch, second: Oklch): number =>
  ratioOfLuminances(luminance(first), luminance(second));
