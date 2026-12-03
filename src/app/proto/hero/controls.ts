export enum Treatment {
  Container = 'Container',
  Measure = 'Measure',
  Margin = 'Margin',
}

export const TREATMENTS: ReadonlyArray<Treatment> = Object.values(Treatment);

export enum ControlName {
  Leading = 'leading',
  SizeMin = 'size at 390px',
  SizeMax = 'size at 1440px',
  Stretch = 'width',
  WordStep = 'word step',
  LineDelay = 'line start',
  TitleWeight = 'title weight',
  HeadingWeight = 'heading weight',
  Measure = 'measure (Measure only)',
}

export enum Unit {
  None = '',
  Px = 'px',
  Percent = '%',
  Ms = 'ms',
  Em = 'em',
}

export interface Control {
  readonly name: ControlName;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly initial: number;
  readonly unit: Unit;
}

export type Values = Readonly<Record<ControlName, number>>;

export const CONTROLS: ReadonlyArray<Control> = [
  {
    name: ControlName.Leading,
    min: 0.85,
    max: 1.15,
    step: 0.01,
    initial: 0.95,
    unit: Unit.None,
  },
  {
    name: ControlName.SizeMin,
    min: 32,
    max: 64,
    step: 1,
    initial: 44,
    unit: Unit.Px,
  },
  {
    name: ControlName.SizeMax,
    min: 72,
    max: 136,
    step: 1,
    initial: 104,
    unit: Unit.Px,
  },
  {
    name: ControlName.Stretch,
    min: 62,
    max: 100,
    step: 1,
    initial: 75,
    unit: Unit.Percent,
  },
  {
    name: ControlName.WordStep,
    min: 20,
    max: 90,
    step: 1,
    initial: 45,
    unit: Unit.Ms,
  },
  {
    name: ControlName.LineDelay,
    min: 400,
    max: 1500,
    step: 10,
    initial: 950,
    unit: Unit.Ms,
  },
  {
    name: ControlName.TitleWeight,
    min: 400,
    max: 900,
    step: 10,
    initial: 650,
    unit: Unit.None,
  },
  {
    name: ControlName.HeadingWeight,
    min: 400,
    max: 900,
    step: 10,
    initial: 600,
    unit: Unit.None,
  },
  {
    name: ControlName.Measure,
    min: 6,
    max: 14,
    step: 0.1,
    initial: 8.6,
    unit: Unit.Em,
  },
];

export const INITIAL_VALUES: Values = Object.fromEntries(
  CONTROLS.map((control) => [control.name, control.initial]),
) as Values;

export const SPEEDS: ReadonlyArray<number> = [1, 0.5, 0.25];

const FLUID_FROM_PX = 390;
const FLUID_TO_PX = 1440;
const ROOT_PX = 16;
const VIEWPORT_PERCENT = 100;
const MASK_DESCENT_EM = 0.06;
const WORD_DURATION_MS = 700;
const SUPPORT_DURATION_MS = 600;
const ACTIONS_DELAY_MS = 350;
const LINE_DURATION_MS = 500;
const DECIMALS = 4;

const rounded = (value: number): number => Number(value.toFixed(DECIMALS));

const rem = (px: number): string => `${rounded(px / ROOT_PX)}rem`;

const displaySize = (min: number, max: number): string => {
  const slope = (max - min) / (FLUID_TO_PX - FLUID_FROM_PX);
  const intercept = min - slope * FLUID_FROM_PX;
  return `clamp(${rem(min)}, ${rem(intercept)} + ${rounded(slope * VIEWPORT_PERCENT)}vw, ${rem(max)})`;
};

export const wordStartPercent = (leading: number): number =>
  Math.ceil(VIEWPORT_PERCENT + (MASK_DESCENT_EM / leading) * VIEWPORT_PERCENT);

const scaled = (ms: number, speed: number): string =>
  `${rounded(ms / speed)}ms`;

export const variablesOf = (
  values: Values,
  speed: number,
): ReadonlyArray<readonly [string, string]> => [
  [
    '--text-display',
    displaySize(values[ControlName.SizeMin], values[ControlName.SizeMax]),
  ],
  ['--text-display--line-height', `${values[ControlName.Leading]}`],
  ['--intro-word-start', `${wordStartPercent(values[ControlName.Leading])}%`],
  ['--proto-stretch', `${values[ControlName.Stretch]}%`],
  ['--intro-word-step', scaled(values[ControlName.WordStep], speed)],
  ['--intro-line-delay', scaled(values[ControlName.LineDelay], speed)],
  ['--intro-word-duration', scaled(WORD_DURATION_MS, speed)],
  ['--intro-support-duration', scaled(SUPPORT_DURATION_MS, speed)],
  ['--intro-actions-delay', scaled(ACTIONS_DELAY_MS, speed)],
  ['--intro-line-duration', scaled(LINE_DURATION_MS, speed)],
  ['--text-title--font-weight', `${values[ControlName.TitleWeight]}`],
  ['--text-heading--font-weight', `${values[ControlName.HeadingWeight]}`],
  ['--proto-measure', `${values[ControlName.Measure]}`],
];

export const configOf = (
  treatment: Treatment,
  values: Values,
  speed: number,
): string =>
  [
    `treatment: ${treatment}`,
    ...CONTROLS.map(
      (control) => `${control.name}: ${values[control.name]}${control.unit}`,
    ),
    `start distance: ${wordStartPercent(values[ControlName.Leading])}%`,
    `speed: ${speed}x`,
  ].join(' · ');
