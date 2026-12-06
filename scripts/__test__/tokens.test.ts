import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { countWords, HeroText } from '../../src/copy.ts';
import { Curve, THEME_COLOR } from '../../src/theme.ts';
import {
  SmootherElementId,
  CAPTURE_SECONDS,
  GROUP_SECONDS,
  REDUCED_SECONDS,
  WORD_START_PERCENT,
  WORD_STEP_SECONDS,
} from '../../src/motion/settings.ts';
import { SOURCE_FOLDER } from '../check-coverage.ts';
import { filesIn, NOT_FOUND, temporaryFolder } from './helpers/files.ts';
import { contrastRatio, parseOklch, toHex } from './helpers/oklch.ts';

enum Role {
  Background = 'background',
  Foreground = 'foreground',
  Muted = 'muted',
  MutedForeground = 'muted-foreground',
  Input = 'input',
  Primary = 'primary',
  PrimaryHover = 'primary-hover',
  PrimaryForeground = 'primary-foreground',
  Ring = 'ring',
  Border = 'border',
  Accent = 'accent',
  ImageEdge = 'image-edge',
}

enum Namespace {
  Color = 'color',
  Text = 'text',
  Radius = 'radius',
  Ease = 'ease',
  Container = 'container',
}

enum Container {
  Page = 'page',
  Prose = 'prose',
}

interface ColourPair {
  readonly foreground: Role;
  readonly background: Role;
  readonly minimum: number;
}

interface Stylesheet {
  readonly theme: string;
  readonly outside: string;
}

const STYLESHEET = 'src/app/globals.css';
const THEME_MODULE = join('src', 'theme.ts');
const FONT_FOLDER = 'src/app/fonts';
const THEME_OPENING = '@theme {';
const BLOCK_END = '\n}\n';
const TEXT_CONTRAST = 4.5;
const EDGE_CONTRAST = 3;
const FONT_BUDGET_BYTES = 160_000;
const EXTRA_FONT_BYTES = 30_000;
const CODE_FILE = /\.(ts|tsx|css)$/;
const FONT_FILE = /\.woff2$/;
const LICENCE_FILE = /^OFL-(.+)\.txt$/;
const HEX_COLOUR = /#(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{3,4})\b/i;
const COLOUR_TOKEN = /^\s*--color-([\w-]+):\s*([^;]+);/gm;
const CLEARED_NAMESPACE = /^\s*--([\w-]+)-\*:\s*initial;/gm;
const FORBIDDEN_OUTSIDE_THEME: ReadonlyArray<RegExp> = [
  /oklch\(/,
  /rgba?\(/,
  /hsla?\(/,
  /cubic-bezier\(/,
  HEX_COLOUR,
];
const DARK_VARIANT = /\bdark:/;
const COLOUR_SCHEME_QUERY = 'prefers-color-scheme';
const CONTAINER_CLEAR = '--container-*: initial;';
const PROSE_CLEAR = '--max-width-prose: initial;';
const CONTAINER_NAME = /--container-[\w-]+:/;
const CONTAINER_TOKEN = /--container-([\w-]+):\s*([^;]+);/gm;
const BREAKPOINT_TOKEN = /--breakpoint-([\w-]+):\s*([^;]+);/gm;
const EASE_TOKEN = /--ease-([\w-]+):\s*([^;]+);/gm;
const CUBIC_BEZIER = /^cubic-bezier\(([^)]+)\)$/;
const DEFAULT_CURVE_TOKEN =
  /^\s*--default-transition-timing-function:\s*([^;]+);/m;
const BASE_HTML_RULE = /@layer base\s*\{\s*html\s*\{([^}]*)\}/;
const SCROLL_PADDING_DECLARATION = /scroll-padding-top:\s*([^;]+);/;
const SCROLL_PADDING = 'calc(var(--spacing-header) + --spacing(2))';
const DEFAULT_CURVE = 'var(--ease-standard)';
const REM_VALUE = /^\d+(\.\d+)?rem$/;
const XS_BREAKPOINT = '23rem';
const CUBIC_BEZIER_NUMBERS = 4;

const PAIRS: ReadonlyArray<ColourPair> = [
  ...[Role.Foreground, Role.MutedForeground, Role.Primary].map(
    (foreground) => ({
      foreground,
      background: Role.Background,
      minimum: TEXT_CONTRAST,
    }),
  ),
  {
    foreground: Role.MutedForeground,
    background: Role.Muted,
    minimum: TEXT_CONTRAST,
  },
  ...[Role.Primary, Role.PrimaryHover].map((background) => ({
    foreground: Role.PrimaryForeground,
    background,
    minimum: TEXT_CONTRAST,
  })),
  ...[Role.Input, Role.Ring].map((foreground) => ({
    foreground,
    background: Role.Background,
    minimum: EDGE_CONTRAST,
  })),
];

const css = readFileSync(STYLESHEET, 'utf8');

const split = (text: string): Stylesheet => {
  const start = text.indexOf(THEME_OPENING);
  const end = start === NOT_FOUND ? NOT_FOUND : text.indexOf(BLOCK_END, start);
  return end === NOT_FOUND
    ? { theme: '', outside: text }
    : {
        theme: text.slice(start, end),
        outside: text.slice(0, start) + text.slice(end),
      };
};

const tokensOf = (
  text: string,
  pattern: RegExp,
): Readonly<Record<string, string>> =>
  Object.fromEntries(
    Array.from(split(text).theme.matchAll(pattern)).map(
      ([, name = '', value = '']) => [name, value.trim()],
    ),
  );

const coloursOf = (text: string): Readonly<Record<string, string>> =>
  tokensOf(text, COLOUR_TOKEN);

const tokenProblems = (text: string): ReadonlyArray<string> => {
  const { theme, outside } = split(text);
  const cleared = Array.from(theme.matchAll(CLEARED_NAMESPACE)).map(
    ([, namespace]) => namespace,
  );
  return [
    ...Object.values(Namespace)
      .filter((namespace) => !cleared.includes(namespace))
      .map((namespace) => `@theme does not clear --${namespace}-*`),
    ...Object.entries(coloursOf(text))
      .filter(([, value]) => !value.startsWith('oklch('))
      .map(([name, value]) => `--color-${name} is not oklch(): ${value}`),
    ...FORBIDDEN_OUTSIDE_THEME.filter((pattern) => pattern.test(outside)).map(
      (pattern) => `a value outside @theme matches ${pattern}`,
    ),
  ];
};

const containerProblems = (text: string): ReadonlyArray<string> => {
  const { theme } = split(text);
  const clear = theme.indexOf(CONTAINER_CLEAR);
  const firstContainer = theme.search(CONTAINER_NAME);
  return [
    ...(clear !== NOT_FOUND && clear < firstContainer
      ? []
      : [`${CONTAINER_CLEAR} does not come before the containers`]),
    ...(theme.includes(PROSE_CLEAR)
      ? []
      : [`${PROSE_CLEAR} is missing, so max-w-prose reads Tailwind's 65ch`]),
    ...Object.keys(tokensOf(text, CONTAINER_TOKEN))
      .filter((name) => !Object.values(Container).some((kept) => kept === name))
      .map((name) => `--container-${name} is not a container of the design`),
  ];
};

const breakpointProblems = (text: string): ReadonlyArray<string> =>
  Object.entries(tokensOf(text, BREAKPOINT_TOKEN))
    .filter(([, value]) => !REM_VALUE.test(value))
    .map(([name, value]) => `--breakpoint-${name} is not in rem: ${value}`);

const defaultCurveProblems = (text: string): ReadonlyArray<string> => {
  const value = DEFAULT_CURVE_TOKEN.exec(split(text).theme)?.[1]?.trim();
  return value === DEFAULT_CURVE
    ? []
    : [
        `--default-transition-timing-function is not ${DEFAULT_CURVE}: ${value}`,
      ];
};

const scrollPaddingProblems = (text: string): ReadonlyArray<string> => {
  const rule = BASE_HTML_RULE.exec(text)?.[1] ?? '';
  const value = SCROLL_PADDING_DECLARATION.exec(rule)?.[1]?.trim();
  return value === SCROLL_PADDING
    ? []
    : [`scroll-padding-top of html is not ${SCROLL_PADDING}: ${value}`];
};

const codeFilesHolding = (
  folder: string,
  pattern: RegExp,
): ReadonlyArray<string> =>
  filesIn(folder)
    .filter((path) => CODE_FILE.test(path))
    .filter((path) => pattern.test(readFileSync(path, 'utf8')));

const lettersOf = (name: string): string =>
  name.toLowerCase().replace(/[^a-z]/g, '');

const fontProblems = (folder: string): ReadonlyArray<string> => {
  const names = filesIn(folder).map((path) => path.slice(folder.length + 1));
  const fonts = names.filter((name) => FONT_FILE.test(name));
  const families = names.flatMap((name) => {
    const family = LICENCE_FILE.exec(name)?.[1];
    return family === undefined ? [] : [lettersOf(family)];
  });
  const total = fonts.reduce(
    (sum, name) => sum + statSync(join(folder, name)).size,
    0,
  );
  return [
    ...fonts
      .filter(
        (name) =>
          !families.some((family) => lettersOf(name).startsWith(family)),
      )
      .map((name) => `${name} has no licence beside it`),
    ...(total <= FONT_BUDGET_BYTES
      ? []
      : [`the font files total ${total} bytes, above ${FONT_BUDGET_BYTES}`]),
  ];
};

const committedFontBytes = (): number =>
  filesIn(FONT_FOLDER)
    .filter((path) => FONT_FILE.test(path))
    .reduce((sum, path) => sum + statSync(path).size, 0);

const colourOf = (text: string, role: Role) => {
  const value = coloursOf(text)[role];
  if (value === undefined) throw new Error(`--color-${role} is missing`);
  return parseOklch(value);
};

const ratioOf = (text: string, pair: ColourPair): number =>
  contrastRatio(
    colourOf(text, pair.foreground),
    colourOf(text, pair.background),
  );

const fontFolderWith = (changes: Readonly<Record<string, number>>): string => {
  const folder = temporaryFolder('jl-fonts-');
  filesIn(FONT_FOLDER).forEach((path) =>
    writeFileSync(
      join(folder, path.slice(FONT_FOLDER.length + 1)),
      readFileSync(path),
    ),
  );
  Object.entries(changes).forEach(([name, bytes]) =>
    writeFileSync(join(folder, name), Buffer.alloc(bytes)),
  );
  return folder;
};

describe('each value the site uses is a token of @theme (I-01)', () => {
  it('globals.css clears the five namespaces, writes each colour as oklch(), and writes no colour or curve outside @theme', () => {
    expect(tokenProblems(css)).toEqual([]);
  });

  it('has the 11 colour roles of the spec, the image edge of the Surfaces table (work), and no other', () => {
    expect(Object.keys(coloursOf(css)).toSorted()).toEqual(
      Object.values(Role).toSorted(),
    );
  });

  it.each([
    ['a namespace that is not cleared', '  --radius-*: initial;\n', ''],
    [
      'the container scale not cleared (tokens-followup I-01)',
      '  --container-*: initial;\n',
      '',
    ],
    [
      'a colour that is not oklch()',
      '--color-accent: oklch(0.935 0.019 250);',
      '--color-accent: #e5ecf6;',
    ],
    [
      'a colour outside @theme',
      'background-color: var(--color-accent);',
      'background-color: rgb(229 236 246);',
    ],
    [
      'a curve outside @theme',
      'touch-action: manipulation;',
      'transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);',
    ],
  ])('a copy with %s fails the check', (_name, from, to) => {
    const changed = css.replace(from, to);
    expect(changed, 'the change did not apply').not.toBe(css);
    expect(tokenProblems(changed)).toHaveLength(1);
  });

  it('no file of src/ holds a hex colour, apart from src/theme.ts', () => {
    expect(
      codeFilesHolding(SOURCE_FOLDER, HEX_COLOUR).filter(
        (path) => path !== THEME_MODULE,
      ),
    ).toEqual([]);
  });

  it('finds a hex colour in a component', () => {
    const folder = temporaryFolder('jl-hex-');
    writeFileSync(join(folder, 'part.tsx'), 'export const ink = "#1f3a5f";');
    writeFileSync(join(folder, 'page.tsx'), 'export const link = "/#contact";');
    expect(codeFilesHolding(folder, HEX_COLOUR)).toEqual([
      join(folder, 'part.tsx'),
    ]);
  });
});

describe('the container scale holds only page and prose (tokens-followup I-01)', () => {
  it('clears the scale first, then names only the two containers, 75rem and 65ch', () => {
    expect(containerProblems(css)).toEqual([]);
    expect(tokensOf(css, CONTAINER_TOKEN)).toEqual({
      [Container.Page]: '75rem',
      [Container.Prose]: '65ch',
    });
  });

  it('a copy with --container-2xl fails the check', () => {
    const changed = css.replace(
      '--container-prose: 65ch;',
      '--container-prose: 65ch;\n  --container-2xl: 42rem;',
    );
    expect(changed, 'the change did not apply').not.toBe(css);
    expect(containerProblems(changed)).toEqual([
      '--container-2xl is not a container of the design',
    ]);
  });

  it('a copy that keeps the deprecated --max-width-prose fails the check', () => {
    const changed = css.replace(`  ${PROSE_CLEAR}\n`, '');
    expect(changed, 'the change did not apply').not.toBe(css);
    expect(containerProblems(changed)).toEqual([
      `${PROSE_CLEAR} is missing, so max-w-prose reads Tailwind's 65ch`,
    ]);
  });

  it('a copy with the clear after the containers fails the check', () => {
    const changed = css
      .replace(`  ${CONTAINER_CLEAR}\n`, '')
      .replace(
        '--container-prose: 65ch;',
        `--container-prose: 65ch;\n  ${CONTAINER_CLEAR}`,
      );
    expect(changed, 'the change did not apply').not.toBe(css);
    expect(containerProblems(changed)).toEqual([
      `${CONTAINER_CLEAR} does not come before the containers`,
    ]);
  });
});

describe('the scroll padding is calculated from the header (tokens-followup I-02)', () => {
  it('the html rule of @layer base is the header token plus --spacing(2)', () => {
    expect(scrollPaddingProblems(css)).toEqual([]);
  });

  it('a copy with a fixed value fails the check', () => {
    const changed = css.replace(SCROLL_PADDING, '4rem');
    expect(changed, 'the change did not apply').not.toBe(css);
    expect(scrollPaddingProblems(changed)).toEqual([
      `scroll-padding-top of html is not ${SCROLL_PADDING}: 4rem`,
    ]);
  });
});

describe('each breakpoint is in rem (tokens-followup I-03)', () => {
  it('defines xs as 23rem, and every breakpoint in rem', () => {
    expect(tokensOf(css, BREAKPOINT_TOKEN)).toEqual(
      expect.objectContaining({ xs: XS_BREAKPOINT }),
    );
    expect(breakpointProblems(css)).toEqual([]);
  });

  it('a copy with --breakpoint-xs: 368px fails the check', () => {
    const changed = css.replace(
      `--breakpoint-xs: ${XS_BREAKPOINT};`,
      '--breakpoint-xs: 368px;',
    );
    expect(changed, 'the change did not apply').not.toBe(css);
    expect(breakpointProblems(changed)).toEqual([
      '--breakpoint-xs is not in rem: 368px',
    ]);
  });
});

describe('the default curve refers to --ease-standard (tokens-followup I-04)', () => {
  it('sets --default-transition-timing-function to var(--ease-standard) in @theme', () => {
    expect(defaultCurveProblems(css)).toEqual([]);
  });

  it('a copy with the literal ease fails the check', () => {
    const changed = css.replace(
      `--default-transition-timing-function: ${DEFAULT_CURVE};`,
      '--default-transition-timing-function: ease;',
    );
    expect(changed, 'the change did not apply').not.toBe(css);
    expect(defaultCurveProblems(changed)).toEqual([
      `--default-transition-timing-function is not ${DEFAULT_CURVE}: ease`,
    ]);
  });
});

describe('the colour pairs meet WCAG 2 AA (I-02)', () => {
  it.each(PAIRS)('$foreground on $background is $minimum:1 or more', (pair) => {
    expect(ratioOf(css, pair)).toBeGreaterThanOrEqual(pair.minimum);
  });

  it('the pair on muted fails when muted-foreground is neutral-500', () => {
    const changed = css.replace(
      '--color-muted-foreground: oklch(0.445 0.014 250);',
      '--color-muted-foreground: oklch(0.555 0.014 250);',
    );
    expect(changed, 'the change did not apply').not.toBe(css);
    expect(
      ratioOf(changed, {
        foreground: Role.MutedForeground,
        background: Role.Muted,
        minimum: TEXT_CONTRAST,
      }),
    ).toBeLessThan(TEXT_CONTRAST);
  });
});

describe('the font files (I-03)', () => {
  it('each has its licence beside it, and they total 160,000 bytes or less', () => {
    expect(fontProblems(FONT_FOLDER)).toEqual([]);
  });

  it('finds a font file with no licence, and a total above the budget', () => {
    expect(
      fontProblems(fontFolderWith({ 'Extra-Bold.woff2': EXTRA_FONT_BYTES })),
    ).toEqual([
      'Extra-Bold.woff2 has no licence beside it',
      `the font files total ${committedFontBytes() + EXTRA_FONT_BYTES} bytes, above ${FONT_BUDGET_BYTES}`,
    ]);
  });
});

describe('the site has one theme (I-04)', () => {
  it('no file of src/ uses the dark: variant', () => {
    expect(codeFilesHolding(SOURCE_FOLDER, DARK_VARIANT)).toEqual([]);
  });

  it('globals.css has no prefers-color-scheme rule', () => {
    expect(css).not.toContain(COLOUR_SCHEME_QUERY);
  });
});

describe('THEME_COLOR is the paper colour (I-05)', () => {
  it('is the sRGB hex of --color-background', () => {
    expect(THEME_COLOR).toBe(toHex(colourOf(css, Role.Background)));
  });
});

const CURVE_TOKENS: Readonly<Record<keyof typeof Curve, string>> = {
  Out: 'out',
  OutExpo: 'out-expo',
  Standard: 'standard',
};

const EASE_KEYWORD = 'ease';
const EASE_KEYWORD_NUMBERS = '0.25, 0.1, 0.25, 1';

const curveNumbersOf = (value: string): string | undefined =>
  CUBIC_BEZIER.exec(value)?.[1] ??
  (value === EASE_KEYWORD ? EASE_KEYWORD_NUMBERS : undefined);

const numbersOf = (curve: string): ReadonlyArray<number> =>
  curve.split(',').map((number) => Number(number.trim()));

const curveProblems = (text: string): ReadonlyArray<string> => {
  const eases = tokensOf(text, EASE_TOKEN);
  return Object.entries(CURVE_TOKENS)
    .filter(([member, token]) => {
      const value = eases[token];
      const css = value === undefined ? undefined : curveNumbersOf(value);
      const code = Curve[member as keyof typeof Curve];
      return (
        css === undefined ||
        numbersOf(css).join() !== numbersOf(code).join() ||
        numbersOf(code).length !== CUBIC_BEZIER_NUMBERS
      );
    })
    .map(([, token]) => `--ease-${token}`);
};

describe('Curve agrees with the curves of @theme (motion-foundation I-04)', () => {
  it('each member has the four numbers of its --ease-* token', () => {
    expect(curveProblems(css)).toEqual([]);
  });

  it('names each member of Curve', () => {
    expect(Object.keys(CURVE_TOKENS).toSorted()).toEqual(
      Object.keys(Curve).toSorted(),
    );
  });

  it('finds a copy with one changed number', () => {
    expect(
      curveProblems(
        css.replace(
          'cubic-bezier(0.19, 1, 0.22, 1)',
          'cubic-bezier(0.19, 1, 0.23, 1)',
        ),
      ),
    ).toEqual(['--ease-out-expo']);
  });

  it('reads the built-in ease of --ease-standard as its four numbers (hero R-04)', () => {
    expect(curveNumbersOf('ease')).toBe(Curve.Standard);
  });

  it('finds a --ease-standard that is no longer ease', () => {
    expect(
      curveProblems(
        css.replace('--ease-standard: ease;', '--ease-standard: ease-out;'),
      ),
    ).toEqual(['--ease-standard']);
  });

  it('finds a token that is gone', () => {
    expect(curveProblems(css.replace(/\s*--ease-out:[^;]+;/, ''))).toEqual([
      '--ease-out',
    ]);
  });
});

const STEP_SAFELIST = /@source inline\("intro-step-\{0\.\.(\d+)\}"\);/;
const HEADLINE_STEP_POSITIONS = 24;
const TOO_LONG_HEADLINE = Array.from(
  { length: HEADLINE_STEP_POSITIONS + 1 },
  (_word, index) => `word${index}`,
).join(' ');

const stepPositionsOf = (text: string): number => {
  const last = STEP_SAFELIST.exec(text)?.[1];
  return last === undefined ? 0 : Number(last) + 1;
};

const stepRangeProblems = (
  text: string,
  headline: string,
): ReadonlyArray<string> => {
  const words = countWords(headline);
  const positions = stepPositionsOf(text);
  return words <= positions
    ? []
    : [`the headline has ${words} words, and intro-step- has ${positions}`];
};

describe('the step range has a position for each word of the headline (hero I-04)', () => {
  it('the safelist of globals.css makes intro-step-0 to intro-step-23, 24 positions', () => {
    expect(stepPositionsOf(css)).toBe(HEADLINE_STEP_POSITIONS);
  });

  it('the headline of the copy fits the range', () => {
    expect(stepRangeProblems(css, HeroText.Headline)).toEqual([]);
  });

  it('a headline of 25 words fails the check', () => {
    expect(stepRangeProblems(css, TOO_LONG_HEADLINE)).toEqual([
      'the headline has 25 words, and intro-step- has 24',
    ]);
  });

  it('a stylesheet with no safelist fails the check', () => {
    const changed = css.replace(STEP_SAFELIST, '');
    expect(changed, 'the change did not apply').not.toBe(css);
    expect(stepRangeProblems(changed, HeroText.Headline)).toHaveLength(1);
  });
});

const HOVER_LINE_RULE = /(?:^|\n)\s*\.hover-line\s*\{([^}]*)\}/;
const HOVER_LINE_TRANSITION =
  /transition:\s*clip-path\s+var\((--[\w-]+)\)\s+var\(--([\w-]+)\);/;
const VALUE_SEPARATOR = ' · ';

const customPropertyOf = (text: string, name: string): string | undefined =>
  new RegExp(`${name}:\\s*([^;]+);`).exec(text)?.[1]?.trim();

const hoverLineValueOf = (text: string): string | undefined => {
  const rule = HOVER_LINE_RULE.exec(text)?.[1] ?? '';
  const [, durationProperty, curve] = HOVER_LINE_TRANSITION.exec(rule) ?? [];
  const duration =
    durationProperty === undefined
      ? undefined
      : customPropertyOf(text, durationProperty);
  return duration === undefined || curve === undefined
    ? undefined
    : `${duration}${VALUE_SEPARATOR}${curve}`;
};

describe('the value of the hover line is its own transition (hero I-03)', () => {
  it('the rule .hover-line of globals.css is 200ms on --ease-out, the value of the copy', () => {
    expect(hoverLineValueOf(css)).toBe(HeroText.HoverValue);
  });

  it.each([
    [
      'a changed time',
      '--hover-line-duration: 200ms;',
      '--hover-line-duration: 250ms;',
    ],
    [
      'a changed curve',
      'var(--hover-line-duration) var(--ease-out)',
      'var(--hover-line-duration) var(--ease-out-expo)',
    ],
  ])('a copy with %s fails the check', (_name, from, to) => {
    const changed = css.replace(from, to);
    expect(changed, 'the change did not apply').not.toBe(css);
    expect(hoverLineValueOf(changed)).not.toBe(HeroText.HoverValue);
  });

  it('a copy with no rule .hover-line fails the check', () => {
    expect(hoverLineValueOf(css.replace('.hover-line {', '.line {'))).toBe(
      undefined,
    );
  });
});

enum Unit {
  Milliseconds = 'ms',
  Pixels = 'px',
  Percent = '%',
}

interface SharedValue {
  readonly property: string;
  readonly unit: Unit;
  readonly code: number;
}

const MS_PER_SECOND = 1000;
const INTRO_PROPERTY = /(--intro-[\w-]+):\s*([^;]+);/g;

const SHARED_VALUES: ReadonlyArray<SharedValue> = [
  {
    property: '--intro-word-step',
    unit: Unit.Milliseconds,
    code: WORD_STEP_SECONDS,
  },
  {
    property: '--intro-support-duration',
    unit: Unit.Milliseconds,
    code: GROUP_SECONDS,
  },
  {
    property: '--intro-reduced-duration',
    unit: Unit.Milliseconds,
    code: REDUCED_SECONDS,
  },
  {
    property: '--intro-word-start',
    unit: Unit.Percent,
    code: WORD_START_PERCENT,
  },
];

const introPropertiesOf = (text: string): Readonly<Record<string, string>> =>
  Object.fromEntries(
    Array.from(text.matchAll(INTRO_PROPERTY)).map(
      ([, property = '', value = '']) => [property, value.trim()],
    ),
  );

const cssNumberOf = (value: string | undefined, unit: Unit): number => {
  if (value === undefined || !value.endsWith(unit)) return Number.NaN;
  const number = Number(value.slice(0, -unit.length));
  return unit === Unit.Milliseconds ? number / MS_PER_SECOND : number;
};

const sharedValueProblems = (text: string): ReadonlyArray<string> => {
  const properties = introPropertiesOf(text);
  return SHARED_VALUES.filter(
    ({ property, unit, code }) =>
      cssNumberOf(properties[property], unit) !== code,
  ).map(({ property }) => property);
};

describe('the four values shared by the CSS intro and the GSAP entrance agree (hero I-02)', () => {
  it('the word step, the support time, the reduced fade and the start distance are the same in globals.css and settings.ts', () => {
    expect(sharedValueProblems(css)).toEqual([]);
  });

  it('the values are those of the Motion table and of the measured mask', () => {
    expect(introPropertiesOf(css)).toMatchObject({
      '--intro-word-step': '45ms',
      '--intro-support-duration': '600ms',
      '--intro-reduced-duration': '300ms',
      '--intro-word-start': '107%',
    });
  });

  it.each([
    [
      '--intro-word-step: 45ms;',
      '--intro-word-step: 50ms;',
      '--intro-word-step',
    ],
    [
      '--intro-support-duration: 600ms;',
      '--intro-support-duration: 0.6s;',
      '--intro-support-duration',
    ],
    [
      '--intro-reduced-duration: 300ms;',
      '--intro-reduced-duration: 200ms;',
      '--intro-reduced-duration',
    ],
    [
      '--intro-word-start: 107%;',
      '--intro-word-start: 100%;',
      '--intro-word-start',
    ],
  ])('a copy with %s changed to %s fails the check', (from, to, property) => {
    const changed = css.replace(from, to);
    expect(changed, 'the change did not apply').not.toBe(css);
    expect(sharedValueProblems(changed)).toEqual([property]);
  });
});

const INNER_RULE = /([^{}]+)\{([^{}]*)\}/g;
const INTRO_CLASS = /\.intro-(?!play\b)[\w-]+/;
const PLAY_CLASS = /\.intro-play\b/;
const MOVING_PROPERTY =
  /(?:^|[;\s])(animation(?:-[\w-]+)?|opacity|transform|translate|clip-path)\s*:/;

const introRulesOutsidePlay = (text: string): ReadonlyArray<string> =>
  Array.from(text.matchAll(INNER_RULE))
    .map(([, selector = '', body = '']) => ({
      selector: selector.trim(),
      body,
    }))
    .filter(
      ({ selector, body }) =>
        INTRO_CLASS.test(selector) &&
        !PLAY_CLASS.test(selector) &&
        MOVING_PROPERTY.test(body),
    )
    .map(({ selector }) => selector);

describe('without intro-play the hero is complete (hero I-06)', () => {
  it('each rule that moves or hides an intro-* class is below .intro-play', () => {
    expect(introRulesOutsidePlay(css)).toEqual([]);
  });

  it('finds the rules of the intro, so the check reads them', () => {
    expect(
      Array.from(css.matchAll(INNER_RULE)).filter(([, selector = '']) =>
        PLAY_CLASS.test(selector),
      ).length,
    ).toBeGreaterThan(0);
  });

  it.each([
    ['opacity', '.intro-word {\n    opacity: 0;\n  }'],
    ['an animation', '.intro-word {\n    animation: intro-fade 1s both;\n  }'],
    ['a transform', '.intro-actions {\n    transform: translateY(6px);\n  }'],
    [
      'a hidden clip-path',
      '.intro-line {\n    clip-path: inset(0 100% 0 0);\n  }',
    ],
    ['a translate', '.intro-step-0 {\n    translate: 0 10px;\n  }'],
  ])(
    'a copy with %s on an intro class outside .intro-play fails the check',
    (_name, rule) => {
      const changed = css.replace(
        '@layer components {',
        `@layer components {\n  ${rule}\n`,
      );
      expect(changed, 'the change did not apply').not.toBe(css);
      expect(introRulesOutsidePlay(changed)).toHaveLength(1);
    },
  );

  it('the step utility sets only a custom property, and the hover line is the one exception, without an intro class', () => {
    expect(css).toMatch(
      /@utility intro-step-\* \{\s*--intro-step: --value\(integer\);\s*\}/,
    );
    expect(introRulesOutsidePlay(css)).toEqual([]);
  });
});

const HOVER_ONLY_BLOCK =
  /@media \(hover: hover\) and \(prefers-reduced-motion: no-preference\)\s*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g;
const HOVER_LINE_CLASS = /\.hover-line\b/;
const CLIP_PATH = /(?:^|[;\s])clip-path\s*:/;

const hoverLineClipsOutsideHover = (text: string): ReadonlyArray<string> =>
  Array.from(text.replace(HOVER_ONLY_BLOCK, '').matchAll(INNER_RULE))
    .map(([, selector = '', body = '']) => ({
      selector: selector.trim(),
      body,
    }))
    .filter(
      ({ selector, body }) =>
        HOVER_LINE_CLASS.test(selector) && CLIP_PATH.test(body),
    )
    .map(({ selector }) => selector);

describe('the hover line is hidden only on a device that can hover, with no reduced motion (hero I-06)', () => {
  it('each rule that sets clip-path on .hover-line is in that media query', () => {
    expect(hoverLineClipsOutsideHover(css)).toEqual([]);
  });

  it('the media query holds the rules that hide and show the line, so the check reads them', () => {
    const block = css.match(HOVER_ONLY_BLOCK)?.[0] ?? '';
    expect(
      hoverLineClipsOutsideHover(block.replace(/^@media[^{]*\{/, '')),
    ).toEqual(['.hover-line', '.hover-phrase:hover .hover-line']);
  });

  it.each([
    [
      'in no media query',
      '@layer components {',
      '@layer components {\n  .hover-line {\n    clip-path: inset(0 100% 0 0);\n  }\n',
    ],
    [
      'in the reduced-motion query',
      '@media (prefers-reduced-motion: reduce) {',
      '@media (prefers-reduced-motion: reduce) {\n    .hover-line {\n      clip-path: inset(0 100% 0 0);\n    }\n',
    ],
  ])(
    'a copy with a clip-path on .hover-line %s fails the check',
    (_name, from, to) => {
      const changed = css.replace(from, to);
      expect(changed, 'the change did not apply').not.toBe(css);
      expect(hoverLineClipsOutsideHover(changed)).toEqual(['.hover-line']);
    },
  );
});

const FONTS_MODULE = join('src', 'app', 'fonts.ts');
const ARCHIVO_CONSTANT =
  /export const (\w+) = localFont\(\{\s*src: '[^']*archivo[^']*'/;
const HEADLINE_STACK = /--font-headline:\s*([^;]+);/;
const QUOTES = /^['"]|['"]$/g;

const archivoFamilyOf = (fonts: string): string | undefined =>
  ARCHIVO_CONSTANT.exec(fonts)?.[1];

const headlineFamiliesOf = (text: string): ReadonlyArray<string> =>
  (HEADLINE_STACK.exec(text)?.[1] ?? '')
    .split(',')
    .map((family) => family.trim().replace(QUOTES, ''))
    .filter((family) => family !== '');

const headlineFontProblems = (
  text: string,
  fonts: string,
): ReadonlyArray<string> => {
  const archivo = archivoFamilyOf(fonts);
  const [first] = headlineFamiliesOf(text);
  if (archivo === undefined)
    return ['fonts.ts has no localFont of the Archivo file'];
  return first === archivo
    ? []
    : [
        `--font-headline starts with ${String(first)}, and next/font names Archivo ${archivo}`,
      ];
};

describe('the headline font stack starts with the family next/font gives Archivo (hero I-07)', () => {
  const fonts = readFileSync(FONTS_MODULE, 'utf8');

  it('--font-headline is archivo, then the condensed fallback face, then sans-serif', () => {
    expect(headlineFontProblems(css, fonts)).toEqual([]);
    expect(headlineFamiliesOf(css)).toEqual([
      'archivo',
      'archivo condensed fallback',
      'sans-serif',
    ]);
  });

  it('the condensed fallback face of the stack is declared, on Arial, with the values of the Type section', () => {
    expect(css).toMatch(
      /@font-face \{\s*font-family: 'archivo condensed fallback';\s*src: local\(Arial\);\s*size-adjust: 82%;\s*ascent-override: 85\.41%;\s*descent-override: 20\.43%;\s*line-gap-override: 0%;\s*\}/,
    );
  });

  it('a copy of fonts.ts with a different constant name fails the check', () => {
    const changed = fonts.replace(
      'export const archivo =',
      'export const archivoVariable =',
    );
    expect(changed, 'the change did not apply').not.toBe(fonts);
    expect(headlineFontProblems(css, changed)).toHaveLength(1);
  });

  it('a copy of globals.css with the fallback first fails the check', () => {
    const changed = css.replace(
      "--font-headline: 'archivo', 'archivo condensed fallback',",
      "--font-headline: 'archivo condensed fallback', 'archivo',",
    );
    expect(changed, 'the change did not apply').not.toBe(css);
    expect(headlineFontProblems(changed, fonts)).toHaveLength(1);
  });
});

const LINE_KEYFRAMES =
  /@keyframes intro-line\s*\{((?:[^{}]*\{[^{}]*\})*)[^{}]*\}/;
const KEYFRAME_STEP = /(from|to)\s*\{\s*clip-path:\s*([^;]+);\s*\}/g;

const lineKeyframesOf = (text: string): Readonly<Record<string, string>> =>
  Object.fromEntries(
    Array.from(
      (LINE_KEYFRAMES.exec(text)?.[1] ?? '').matchAll(KEYFRAME_STEP),
    ).map(([, step = '', value = '']) => [step, value.trim()]),
  );

describe('the dimension line extends from its left end, a clip-path from inset to inset (hero R-01)', () => {
  it('the keyframes of intro-line go from inset(0 100% 0 0) to inset(0), so Chrome interpolates them', () => {
    expect(lineKeyframesOf(css)).toEqual({
      from: 'inset(0 100% 0 0)',
      to: 'inset(0)',
    });
  });

  it('a copy with no end keyframe fails the check, because inset() to none switches at half time', () => {
    const changed = css.replace(
      /(@keyframes intro-line\s*\{\s*from\s*\{[^}]*\})\s*to\s*\{[^}]*\}/,
      '$1',
    );
    expect(changed, 'the change did not apply').not.toBe(css);
    expect(lineKeyframesOf(changed)).not.toHaveProperty('to');
  });
});

const FOCUS_RULE = /\.intro-play \.intro-actions:focus-within\s*\{([^}]*)\}/;
const ANIMATION_NAME_CHANGE = /animation(?:-name)?\s*:/;

const focusRuleProblems = (text: string): ReadonlyArray<string> => {
  const body = FOCUS_RULE.exec(text)?.[1];
  if (body === undefined) return ['no rule for an action that takes focus'];
  return [
    ...(ANIMATION_NAME_CHANGE.test(body)
      ? ['the rule changes the animation, which restarts it on blur']
      : []),
    ...(/animation-delay:\s*0m?s;/.test(body) &&
    /animation-duration:\s*0m?s;/.test(body)
      ? []
      : ['the rule does not end the animation at once']),
  ];
};

describe('an action that takes focus shows at once, and does not replay on blur (hero R-09)', () => {
  it('the focus rule sets the delay and the duration to 0, and keeps the animation', () => {
    expect(focusRuleProblems(css)).toEqual([]);
  });

  it('a copy with animation: none fails the check', () => {
    const changed = css.replace(
      'animation-delay: 0ms;\n    animation-duration: 0ms;',
      'animation: none;',
    );
    expect(changed, 'the change did not apply').not.toBe(css);
    expect(focusRuleProblems(changed)).toHaveLength(2);
  });
});

const CAPTURE_KEYFRAMES =
  /@keyframes intro-capture\s*\{((?:[^{}]*\{[^{}]*\})*)[^{}]*\}/;
const REDUCED_GROUP =
  /@media \(prefers-reduced-motion: reduce\)\s*\{\s*\.intro-play\s*:is\(([^)]*)\)/;
const WORDS_SAFELIST = /@source inline\("intro-words-\{(\d+)\.\.(\d+)\}"\);/;
const WORDS_RULE = /\[class\*='intro-words-'\]\s*\{([^}]*)\}/;

const captureKeyframesOf = (text: string): Readonly<Record<string, string>> =>
  Object.fromEntries(
    Array.from(
      (CAPTURE_KEYFRAMES.exec(text)?.[1] ?? '').matchAll(KEYFRAME_STEP),
    ).map(([, step = '', value = '']) => [step, value.trim()]),
  );

const reducedGroupOf = (text: string): ReadonlyArray<string> =>
  (REDUCED_GROUP.exec(text)?.[1] ?? '')
    .split(',')
    .map((name) => name.trim())
    .filter((name) => name !== '');

describe('the values of the study intro (studies R-07)', () => {
  it('the capture starts at 350ms and continues for 800ms, and the line starts at three quarters of the title', () => {
    expect(introPropertiesOf(css)).toMatchObject({
      '--intro-capture-delay': '350ms',
      '--intro-capture-duration': '800ms',
      '--intro-line-fraction': '0.75',
    });
  });

  it('the capture of the study intro takes as long as the capture of a work entry', () => {
    expect(
      cssNumberOf(
        introPropertiesOf(css)['--intro-capture-duration'],
        Unit.Milliseconds,
      ),
    ).toBe(CAPTURE_SECONDS);
  });

  it('the keyframes of intro-capture go from inset(0 0 100% 0) to inset(0), with an end keyframe', () => {
    expect(captureKeyframesOf(css)).toEqual({
      from: 'inset(0 0 100% 0)',
      to: 'inset(0)',
    });
  });

  it('the capture is in the reduced-motion group, with the words, the actions and the line', () => {
    expect(reducedGroupOf(css)).toEqual([
      '.intro-word',
      '.intro-actions',
      '.intro-line',
      '.intro-capture',
    ]);
  });

  it('a copy with the capture out of the reduced-motion group fails the check', () => {
    const changed = css.replace(', .intro-capture)', ')');
    expect(changed, 'the change did not apply').not.toBe(css);
    expect(reducedGroupOf(changed)).not.toContain('.intro-capture');
  });

  it('the safelist makes intro-words-1 to intro-words-23, and the utility sets only the word count', () => {
    expect(WORDS_SAFELIST.exec(css)?.slice(1)).toEqual(['1', '23']);
    expect(css).toMatch(
      /@utility intro-words-\* \{\s*--intro-word-count: --value\(integer\);\s*\}/,
    );
  });

  it('one rule calculates the line delay from the word count and the values of :root, and holds no delay of its own', () => {
    const body = WORDS_RULE.exec(css)?.[1] ?? '';
    expect(body).toContain('var(--intro-word-count)');
    expect(body).toContain('var(--intro-word-duration)');
    expect(body).toContain('var(--intro-word-step)');
    expect(body).toContain('var(--intro-line-fraction)');
    expect(body).not.toMatch(/\d+m?s\b/);
  });
});

const PRINT_BLOCK = /\n@media print \{\n([\s\S]*?)\n\}\n/;

const printRulesOf = (stylesheet: string): string =>
  PRINT_BLOCK.exec(stylesheet)?.[1] ?? '';

const declarationsOf = (rules: string, selector: string): string =>
  new RegExp(`(?:^|\\n)\\s*${selector} \\{([^}]*)\\}`).exec(rules)?.[1] ?? '';

describe('the print style (resume R-08)', () => {
  it('prints on A4, with a margin of 16mm on each side', () => {
    expect(declarationsOf(printRulesOf(css), '@page')).toMatch(
      /^\s*size: A4;\s*margin: 16mm;\s*$/,
    );
  });

  it('undoes the inline styles of the smoother on its wrapper, its content and body, each with !important', () => {
    const rules = printRulesOf(css);
    expect(
      [
        `#${SmootherElementId.Wrapper}`,
        `#${SmootherElementId.Content}`,
        'body',
      ].map((selector) =>
        declarationsOf(rules, selector)
          .split(';')
          .map((declaration) => declaration.trim())
          .filter((declaration) => declaration !== ''),
      ),
    ).toEqual([
      [
        'position: static !important',
        'overflow: visible !important',
        'height: auto !important',
      ],
      ['transform: none !important'],
      ['height: auto !important'],
    ]);
  });

  it('prints no background', () => {
    expect(declarationsOf(printRulesOf(css), 'html')).toContain(
      'background-color: transparent;',
    );
  });

  it('a copy with the transform of the content left out fails the check', () => {
    const changed = css.replace('transform: none !important;', '');
    expect(changed, 'the change did not apply').not.toBe(css);
    expect(
      declarationsOf(printRulesOf(changed), `#${SmootherElementId.Content}`),
    ).not.toContain('transform');
  });
});
