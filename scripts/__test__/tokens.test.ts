import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { HeroText } from '../../src/copy.ts';
import { HoverLineClass } from '../../src/motion/settings.ts';
import { PERCENT_SCALE } from '../../src/numbers.ts';
import { THEME_COLOR } from '../../src/theme.ts';
import { isTestPath, SOURCE_FOLDER } from '../check-coverage.ts';
import {
  filesIn,
  folderWith,
  GENERATED_BUTTON,
  NOT_FOUND,
  temporaryFolder,
} from './helpers/files.ts';
import {
  BLACK,
  contrastRatio,
  over,
  parseOklch,
  srgbContrastRatio,
  toHex,
  toSrgb,
} from './helpers/oklch.ts';

enum Role {
  Background = 'background',
  Foreground = 'foreground',
  Muted = 'muted',
  MutedForeground = 'muted-foreground',
  Input = 'input',
  Primary = 'primary',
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
  Lead = 'lead',
  Body = 'body',
}

enum ThemeProblem {
  NoDarkVariant = 'globals.css does not hold the custom variant dark',
  SetsDarkClass = 'sets the class dark',
  SmallSizeNotRead = 'type-small does not read --text-sm and its line height',
  SmallSizeWritten = 'a type rule writes the font-size of --text-sm',
  StudyLineStart = 'a rule sets another start for the line of a study',
  StillLineMoves = 'with less motion or in print a line still moves',
  NamespaceNotCleared = '@theme does not clear',
  ColourNotOklch = 'a colour is not oklch():',
  ValueOutsideTheme = 'a value outside @theme matches',
  ContainerClearLate = 'the clear of the container scale does not come before the containers',
  ProseClearMissing = "the clear of the prose width is missing, so max-w-prose reads Tailwind's 65ch",
  ContainerNotOfDesign = 'a container is not of the design:',
  BreakpointNotRem = 'a breakpoint is not in rem:',
  DefaultCurveNotStandard = 'the default curve of @theme is not the standard curve:',
  ScrollPaddingNotHeader = 'scroll-padding-top of html is not calculated from the header:',
  FontWithNoLicence = 'a font file has no licence beside it:',
  FontsOverBudget = 'the font files total more bytes than the budget:',
  BuiltTextToken = 'a text token of the built scale:',
  HeadlineFont = 'globals.css holds --font-headline',
  CondensedFace = 'globals.css declares the face archivo condensed fallback',
  NoFirstScreenImport = 'does not import FIRST_SCREEN_BAND',
  WritesFirstScreenTop = 'writes lg:pt-32',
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
const BYTE_OVER_BUDGET = 1;
const CODE_FILE = /\.(ts|tsx|css)$/;
const FONT_FILE = /\.woff2$/;
const LICENCE_FILE = /^OFL-(.+)\.txt$/;
const HEX_COLOUR = /#(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{3,4})\b/i;
const COLOUR_TOKEN = /^\s*--color-([\w-]+):\s*([^;]+);/gm;
const CLEARED_NAMESPACE = /^\s*--([\w-]+)-\*:\s*initial;/gm;
const RGB_VALUE = /rgba?\(/;
const CURVE_VALUE = /cubic-bezier\(/;
const FORBIDDEN_OUTSIDE_THEME: ReadonlyArray<RegExp> = [
  /oklch\(/,
  RGB_VALUE,
  /hsla?\(/,
  CURVE_VALUE,
  HEX_COLOUR,
];
const DARK_VARIANT = /\bdark:/;
const DARK_CLASS = /(?<![\w./-])dark(?![\w:./-])/;
const DARK_CUSTOM_VARIANT = '@custom-variant dark (&:is(.dark *));';
const GENERATED_FOLDER = join('src', 'components', 'ui');
const TYPESCRIPT_FILE = /\.tsx?$/;
const COLOUR_SCHEME_QUERY = 'prefers-color-scheme';
const CONTAINER_CLEAR = '--container-*: initial;';
const PROSE_CLEAR = '--max-width-prose: initial;';
const CONTAINER_NAME = /--container-[\w-]+:/;
const tokenPattern = (namespace: string): RegExp =>
  new RegExp(`--${namespace}-([\\w-]+):\\s*([^;]+);`, 'gm');

const CONTAINER_TOKEN = tokenPattern('container');
const BREAKPOINT_TOKEN = tokenPattern('breakpoint');
const DEFAULT_CURVE_TOKEN =
  /^\s*--default-transition-timing-function:\s*([^;]+);/m;
const BASE_HTML_RULE = /@layer base\s*\{\s*html\s*\{([^}]*)\}/;
const SCROLL_PADDING_DECLARATION = /scroll-padding-top:\s*([^;]+);/;
const SCROLL_PADDING = 'calc(var(--spacing-header) + --spacing(2))';
const DEFAULT_CURVE = 'var(--ease-standard)';
const REM_VALUE = /^\d+(\.\d+)?rem$/;
const XS_BREAKPOINT = '24rem';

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
  {
    foreground: Role.PrimaryForeground,
    background: Role.Primary,
    minimum: TEXT_CONTRAST,
  },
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

type Declarations = Readonly<Record<string, string>>;

const DECLARATION = /([\w-]+):\s*([^;{}]+);/g;
const REGEX_SPECIAL = /[.*+?^${}()|[\]\\]/g;
const ANY_INDENT = '\\s*';
const NO_INDENT = '';

const declarationsIn = (block: string): Declarations =>
  Object.fromEntries(
    Array.from(block.matchAll(DECLARATION)).map(([, name = '', value = '']) => [
      name,
      value.trim(),
    ]),
  );

const ruleBodyOf = (text: string, selector: string, indent: string): string =>
  new RegExp(
    `(?:^|\\n)${indent}${selector.replace(REGEX_SPECIAL, '\\$&')} \\{([^}]*)\\}`,
  ).exec(text)?.[1] ?? '';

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
      .map(
        (namespace) => `${ThemeProblem.NamespaceNotCleared} --${namespace}-*`,
      ),
    ...Object.entries(coloursOf(text))
      .filter(([, value]) => !value.startsWith('oklch('))
      .map(
        ([name, value]) =>
          `${ThemeProblem.ColourNotOklch} --color-${name}: ${value}`,
      ),
    ...FORBIDDEN_OUTSIDE_THEME.filter((pattern) => pattern.test(outside)).map(
      (pattern) => `${ThemeProblem.ValueOutsideTheme} ${pattern}`,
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
      : [ThemeProblem.ContainerClearLate]),
    ...(theme.includes(PROSE_CLEAR) ? [] : [ThemeProblem.ProseClearMissing]),
    ...Object.keys(tokensOf(text, CONTAINER_TOKEN))
      .filter((name) => !Object.values(Container).some((kept) => kept === name))
      .map(
        (name) => `${ThemeProblem.ContainerNotOfDesign} --container-${name}`,
      ),
  ];
};

const breakpointProblems = (text: string): ReadonlyArray<string> =>
  Object.entries(tokensOf(text, BREAKPOINT_TOKEN))
    .filter(([, value]) => !REM_VALUE.test(value))
    .map(
      ([name, value]) =>
        `${ThemeProblem.BreakpointNotRem} --breakpoint-${name}: ${value}`,
    );

const defaultCurveProblems = (text: string): ReadonlyArray<string> => {
  const value = DEFAULT_CURVE_TOKEN.exec(split(text).theme)?.[1]?.trim();
  return value === DEFAULT_CURVE
    ? []
    : [`${ThemeProblem.DefaultCurveNotStandard} ${value}`];
};

const scrollPaddingProblems = (text: string): ReadonlyArray<string> => {
  const rule = BASE_HTML_RULE.exec(text)?.[1] ?? '';
  const value = SCROLL_PADDING_DECLARATION.exec(rule)?.[1]?.trim();
  return value === SCROLL_PADDING
    ? []
    : [`${ThemeProblem.ScrollPaddingNotHeader} ${value}`];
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
      .map((name) => `${ThemeProblem.FontWithNoLicence} ${name}`),
    ...(total <= FONT_BUDGET_BYTES
      ? []
      : [`${ThemeProblem.FontsOverBudget} ${total}`]),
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

  it('has the 10 colour roles of the Colour table and the image edge of the Surfaces table, and no other: no --color-primary-hover (look-home R-13)', () => {
    expect(Object.keys(coloursOf(css)).toSorted()).toEqual(
      Object.values(Role).toSorted(),
    );
  });

  it.each([
    [
      'a namespace that is not cleared',
      '  --radius-*: initial;\n',
      '',
      `${ThemeProblem.NamespaceNotCleared} --radius-*`,
    ],
    [
      'the container scale not cleared (tokens-followup I-01)',
      '  --container-*: initial;\n',
      '',
      `${ThemeProblem.NamespaceNotCleared} --container-*`,
    ],
    [
      'a colour that is not oklch()',
      '--color-accent: oklch(0.935 0.019 250);',
      '--color-accent: #e5ecf6;',
      `${ThemeProblem.ColourNotOklch} --color-accent: #e5ecf6`,
    ],
    [
      'a colour outside @theme',
      'background-color: var(--color-accent);',
      'background-color: rgb(229 236 246);',
      `${ThemeProblem.ValueOutsideTheme} ${RGB_VALUE}`,
    ],
    [
      'a curve outside @theme',
      'touch-action: manipulation;',
      'transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);',
      `${ThemeProblem.ValueOutsideTheme} ${CURVE_VALUE}`,
    ],
  ])('a copy with %s fails the check', (_name, from, to, problem) => {
    const changed = css.replace(from, to);
    expect(changed, 'the change did not apply').not.toBe(css);
    expect(tokenProblems(changed)).toEqual([problem]);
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

describe('the container scale holds the page and the two measures (tokens-followup I-01, look-foundation R-01, look-pages)', () => {
  it('clears the scale first, then names only the three containers: 75rem, 36rem and 30rem, with no prose of the built look', () => {
    expect(containerProblems(css)).toEqual([]);
    expect(tokensOf(css, CONTAINER_TOKEN)).toEqual({
      [Container.Page]: '75rem',
      [Container.Lead]: '36rem',
      [Container.Body]: '30rem',
    });
  });

  it('a copy with --container-2xl fails the check', () => {
    const changed = css.replace(
      '--container-body: 30rem;',
      '--container-body: 30rem;\n  --container-2xl: 42rem;',
    );
    expect(changed, 'the change did not apply').not.toBe(css);
    expect(containerProblems(changed)).toEqual([
      `${ThemeProblem.ContainerNotOfDesign} --container-2xl`,
    ]);
  });

  it('a copy that keeps the deprecated --max-width-prose fails the check', () => {
    const changed = css.replace(`  ${PROSE_CLEAR}\n`, '');
    expect(changed, 'the change did not apply').not.toBe(css);
    expect(containerProblems(changed)).toEqual([
      ThemeProblem.ProseClearMissing,
    ]);
  });

  it('a copy with the --container-prose of the built look fails the check', () => {
    const changed = css.replace(
      '--container-body: 30rem;',
      '--container-body: 30rem;\n  --container-prose: 65ch;',
    );
    expect(changed, 'the change did not apply').not.toBe(css);
    expect(containerProblems(changed)).toEqual([
      `${ThemeProblem.ContainerNotOfDesign} --container-prose`,
    ]);
  });

  it('a copy with the clear after the containers fails the check', () => {
    const changed = css
      .replace(`  ${CONTAINER_CLEAR}\n`, '')
      .replace(
        '--container-body: 30rem;',
        `--container-body: 30rem;\n  ${CONTAINER_CLEAR}`,
      );
    expect(changed, 'the change did not apply').not.toBe(css);
    expect(containerProblems(changed)).toEqual([
      ThemeProblem.ContainerClearLate,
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
      `${ThemeProblem.ScrollPaddingNotHeader} 4rem`,
    ]);
  });
});

describe('each breakpoint is in rem (tokens-followup I-03)', () => {
  it('defines xs as 24rem (look-foundation D4), and every breakpoint in rem', () => {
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
      `${ThemeProblem.BreakpointNotRem} --breakpoint-xs: 368px`,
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
      `${ThemeProblem.DefaultCurveNotStandard} ease`,
    ]);
  });
});

const EASE_TOKEN = tokenPattern('ease');
const MOTION_TABLE_CURVES: Readonly<Record<string, string>> = {
  out: 'cubic-bezier(0.23, 1, 0.32, 1)',
  'out-expo': 'cubic-bezier(0.19, 1, 0.22, 1)',
  standard: 'ease',
};

describe('the curves of @theme are those of the Motion table (motion-foundation I-04, hero R-04)', () => {
  it('--ease-out, --ease-out-expo and --ease-standard hold their values, and no other curve is a token', () => {
    expect(tokensOf(css, EASE_TOKEN)).toEqual(MOTION_TABLE_CURVES);
  });

  it('a copy whose --ease-standard is no longer ease fails the check', () => {
    const changed = css.replace(
      '--ease-standard: ease;',
      '--ease-standard: ease-out;',
    );
    expect(changed, 'the change did not apply').not.toBe(css);
    expect(tokensOf(changed, EASE_TOKEN)).not.toEqual(MOTION_TABLE_CURVES);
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
    const extraBytes =
      FONT_BUDGET_BYTES - committedFontBytes() + BYTE_OVER_BUDGET;
    expect(
      fontProblems(fontFolderWith({ 'Extra-Bold.woff2': extraBytes })),
    ).toEqual([
      `${ThemeProblem.FontWithNoLicence} Extra-Bold.woff2`,
      `${ThemeProblem.FontsOverBudget} ${FONT_BUDGET_BYTES + BYTE_OVER_BUDGET}`,
    ]);
  });
});

const isGenerated = (path: string): boolean =>
  path.startsWith(`${GENERATED_FOLDER}/`);

const darkThemeProblems = (
  text: string,
  folder: string,
): ReadonlyArray<string> => [
  ...(text.includes(DARK_CUSTOM_VARIANT) ? [] : [ThemeProblem.NoDarkVariant]),
  ...codeFilesHolding(folder, DARK_CLASS)
    .filter((path) => TYPESCRIPT_FILE.test(path))
    .map((path) => `${path} ${ThemeProblem.SetsDarkClass}`),
];

describe('the site has one theme (I-04, look-foundation I-05)', () => {
  it('no file of src/ uses the dark: variant, apart from the files that the shadcn CLI writes', () => {
    expect(
      codeFilesHolding(SOURCE_FOLDER, DARK_VARIANT).filter(
        (path) => !isGenerated(path),
      ),
    ).toEqual([]);
  });

  it('a dark: class selects only the class dark, and no file of src/ sets it, the generated folder included', () => {
    expect(darkThemeProblems(css, SOURCE_FOLDER)).toEqual([]);
  });

  it('a copy without the custom variant fails the check', () => {
    const changed = css.replace(`${DARK_CUSTOM_VARIANT}\n`, '');
    expect(changed, 'the change did not apply').not.toBe(css);
    expect(darkThemeProblems(changed, SOURCE_FOLDER)).toHaveLength(1);
  });

  it('a file with the class dark fails the check, and a dark: class or a word with dark in it passes', () => {
    const folder = temporaryFolder('jl-dark-');
    writeFileSync(
      join(folder, 'band.tsx'),
      'export const Band = () => <section className="dark py-8" />;',
    );
    writeFileSync(
      join(folder, 'part.tsx'),
      "export const PART = 'dark:bg-muted https://thrudark.com/';",
    );
    expect(darkThemeProblems(css, folder)).toEqual([
      `${join(folder, 'band.tsx')} ${ThemeProblem.SetsDarkClass}`,
    ]);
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

const HOVER_LINE_RULE = /(?:^|\n)\s*\.hover-line > \*\s*\{([^}]*)\}/;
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
  it('the rule .hover-line > * of globals.css is 200ms on --ease-out, the value of the copy', () => {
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

  it('a copy with no rule .hover-line > * fails the check', () => {
    expect(hoverLineValueOf(css.replace('.hover-line > * {', '.line {'))).toBe(
      undefined,
    );
  });
});

const INTRO_PROPERTY_PREFIX = '--intro-';

const introPropertiesOf = (text: string): Declarations =>
  Object.fromEntries(
    Object.entries(declarationsIn(text)).filter(([property]) =>
      property.startsWith(INTRO_PROPERTY_PREFIX),
    ),
  );

const ROOT_RULE = /:root\s*\{([^}]*)\}/;

describe('the values of the intro in :root are those of the line, and only those', () => {
  it('holds the start of the line of a first screen, 200ms, and no value of the words, of a word count or of a fade (look-foundation R-11)', () => {
    expect(introPropertiesOf(ROOT_RULE.exec(css)?.[1] ?? '')).toEqual({
      '--intro-line-delay': '200ms',
    });
  });

  it('holds the 500ms of each line, of a first screen and below it (look-home R-07, R-08)', () => {
    expect(
      customPropertyOf(ROOT_RULE.exec(css)?.[1] ?? '', '--line-duration'),
    ).toBe('500ms');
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
    ['opacity', '.intro-line {\n    opacity: 0;\n  }'],
    ['an animation', '.intro-line {\n    animation: intro-fade 1s both;\n  }'],
    ['a transform', '.intro-line {\n    transform: translateY(6px);\n  }'],
    [
      'a hidden clip-path',
      '.intro-line {\n    clip-path: inset(0 100% 0 0);\n  }',
    ],
    ['a translate', '.intro-line {\n    translate: 0 10px;\n  }'],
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
});

const HOVER_ONLY_BLOCK =
  /@media \(hover: hover\) and \(prefers-reduced-motion: no-preference\)\s*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g;
const HOVER_LINE_CLASS = /\.hover-line\b/;
const CLIP_PATH = /(?:^|[;\s])clip-path\s*:/;
const POINTER_EVENTS = /pointer-events:\s*([\w-]+);/;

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
    ).toEqual([
      `.${HoverLineClass.Line} > *`,
      `.${HoverLineClass.Wrap}:hover > .${HoverLineClass.Line} > *`,
    ]);
  });

  it('the line takes the pointer only while its wrapper is hovered, so a part of the line still hidden keeps the hover and a hidden line does not start it', () => {
    const block = css.match(HOVER_ONLY_BLOCK)?.[0] ?? '';
    expect(
      Array.from(block.replace(/^@media[^{]*\{/, '').matchAll(INNER_RULE))
        .map(([, selector = '', body = '']) => [
          selector.trim(),
          POINTER_EVENTS.exec(body)?.[1],
        ])
        .filter(([, value]) => value !== undefined),
    ).toEqual([
      [`.${HoverLineClass.Line}`, 'none'],
      [`.${HoverLineClass.Wrap}:hover > .${HoverLineClass.Line}`, 'auto'],
    ]);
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

const LINE_KEYFRAMES =
  /@keyframes line-extend\s*\{((?:[^{}]*\{[^{}]*\})*)[^{}]*\}/;
const KEYFRAME_STEP = /(from|to)\s*\{\s*transform:\s*([^;]+);\s*\}/g;
const LAYER_INDENT = ' {2}';
const NESTED_RULE_INDENT = ' {4}';
const FIRST_SCREEN_RULE = '.intro-play .intro-line .line-rule';
const PENDING_RULE = '.line-pending .line-rule';
const PLAY_RULE = '.line-play .line-rule';
const TOUCH_FREE_HOVER_RULE = '.intro-play .hover-line .line-rule';
const LINE_ANIMATION =
  'line-extend var(--line-duration) var(--ease-out-expo) both';
const STILL_BLOCK =
  /\n {2}@media \(prefers-reduced-motion: reduce\), print \{\n((?:[^{}]*\{[^{}]*\})*)[^{}]*\}/;
const STILL_RULE = /([^{}]+)\{([^{}]*)\}/;
const STILL_SELECTORS: ReadonlyArray<string> = [
  FIRST_SCREEN_RULE,
  PENDING_RULE,
  PLAY_RULE,
];
const STUDY_LINE_OVERRIDES = /intro-words|--intro-line-delay:\s*calc/;

interface StillRule {
  readonly selectors: ReadonlyArray<string>;
  readonly declarations: Declarations;
}

const lineKeyframesOf = (text: string): Readonly<Record<string, string>> =>
  Object.fromEntries(
    Array.from(
      (LINE_KEYFRAMES.exec(text)?.[1] ?? '').matchAll(KEYFRAME_STEP),
    ).map(([, step = '', value = '']) => [step, value.trim()]),
  );

const layerRuleOf = (text: string, selector: string): Declarations =>
  declarationsIn(ruleBodyOf(text, selector, LAYER_INDENT));

const stillRuleOf = (text: string): StillRule => {
  const [, selectors = '', body = ''] =
    STILL_RULE.exec(STILL_BLOCK.exec(text)?.[1] ?? '') ?? [];
  return {
    selectors: selectors
      .split(',')
      .map((selector) => selector.trim())
      .filter((selector) => selector !== ''),
    declarations: declarationsIn(body),
  };
};

const lineProblems = (text: string): ReadonlyArray<string> => {
  const still = stillRuleOf(text);
  return [
    ...(STUDY_LINE_OVERRIDES.test(text) ? [ThemeProblem.StudyLineStart] : []),
    ...(still.selectors.toSorted().join() ===
      STILL_SELECTORS.toSorted().join() &&
    still.declarations.animation === 'none' &&
    still.declarations.transform === 'none'
      ? []
      : [ThemeProblem.StillLineMoves]),
  ];
};

describe('each line extends its two rules from scaleX(0), and the ticks and the value stay (look-home R-07, R-08, D2)', () => {
  it('the keyframes of line-extend start at scaleX(0) and end at the usual state of the rule', () => {
    expect(lineKeyframesOf(css)).toEqual({ from: 'scaleX(0)' });
  });

  it('the line of a first screen extends in 500ms on --ease-out-expo, after the delay of :root (look-foundation R-11)', () => {
    expect(layerRuleOf(css, FIRST_SCREEN_RULE)).toEqual({
      animation: LINE_ANIMATION,
      'animation-delay': 'var(--intro-line-delay)',
    });
  });

  it('a line below the first screen is scaled to 0 while it waits, and extends in the same 500ms with no delay when it plays', () => {
    expect(layerRuleOf(css, PENDING_RULE)).toEqual({ transform: 'scaleX(0)' });
    expect(layerRuleOf(css, PLAY_RULE)).toEqual({ animation: LINE_ANIMATION });
  });

  it('on a device that can hover, the hover line does not extend with the first screen', () => {
    const block = css.match(HOVER_ONLY_BLOCK)?.[0] ?? '';
    expect(
      declarationsIn(
        ruleBodyOf(block, TOUCH_FREE_HOVER_RULE, NESTED_RULE_INDENT),
      ),
    ).toEqual({ animation: 'none' });
  });

  it('no keyframes of the clip of the full line are left', () => {
    expect(css).not.toContain('@keyframes intro-line');
    expect(css).not.toMatch(/\.intro-line\s*\{/);
  });

  it('a copy that hides the value with the rule fails the check', () => {
    const changed = css.replace(`  ${PENDING_RULE} {`, '  .line-pending {');
    expect(changed, 'the change did not apply').not.toBe(css);
    expect(layerRuleOf(changed, PENDING_RULE)).toEqual({});
  });
});

describe('with less motion and in print, each line is complete (look-home R-07, look-foundation R-11)', () => {
  it('one rule in the two media queries stops the animation and the scale of each line, and nothing sets another start for a study', () => {
    expect(stillRuleOf(css)).toEqual({
      selectors: STILL_SELECTORS,
      declarations: { animation: 'none', transform: 'none' },
    });
    expect(lineProblems(css)).toEqual([]);
    expect(css).not.toContain('@keyframes intro-fade');
  });

  it.each([
    [
      'a fade with less motion',
      '      animation: none;\n      transform: none;',
      '      animation: intro-fade 300ms ease both;\n      transform: none;',
    ],
    ['a hidden line left in print', `    ${PENDING_RULE},\n`, ''],
    [
      'the rule under less motion only, not in print',
      '@media (prefers-reduced-motion: reduce), print {',
      '@media (prefers-reduced-motion: reduce) {',
    ],
    [
      'a delay calculated for a study',
      '@layer components {',
      "@layer components {\n  [class*='intro-words-'] {\n    --intro-line-delay: calc(1s * 0.75);\n  }\n",
    ],
  ])('a copy with %s fails the check', (_name, from, to) => {
    const changed = css.replace(from, to);
    expect(changed, 'the change did not apply').not.toBe(css);
    expect(lineProblems(changed)).toHaveLength(1);
  });
});

const PRINT_BLOCK = /\n@media print \{\n([\s\S]*?)\n\}\n/;

const printRulesOf = (stylesheet: string): string =>
  PRINT_BLOCK.exec(stylesheet)?.[1] ?? '';

const declarationsOf = (rules: string, selector: string): string =>
  ruleBodyOf(rules, selector, ANY_INDENT);

describe('the print style (resume R-08)', () => {
  it('prints on A4, with a margin of 16mm on each side', () => {
    expect(declarationsOf(printRulesOf(css), '@page')).toMatch(
      /^\s*size: A4;\s*margin: 16mm;\s*$/,
    );
  });

  it('prints no background', () => {
    expect(declarationsOf(printRulesOf(css), 'html')).toContain(
      'background-color: transparent;',
    );
  });
});

enum TypeRole {
  Display = 'display',
  Title = 'title',
  Heading = 'heading',
  Lead = 'lead',
  Body = 'body',
  Small = 'small',
  Label = 'label',
}

enum TypeStep {
  Base = 'base',
  Medium = 'md',
  Large = 'lg',
}

interface TypeValues {
  readonly size: number;
  readonly lineHeight: number;
  readonly tracking: string;
  readonly weight: string;
}

type TypeRow = Readonly<Record<TypeStep, TypeValues>>;

const PX_PER_REM = 16;
const PX_DECIMALS = 2;
const VARIANT_BLOCK = /@variant (\w+) \{([^{}]*)\}/g;
const REM_SIZE = /^([\d.]+)rem$/;
const RATIO = /^calc\((\d+) \/ (\d+)\)$/;
const THEME_REFERENCE = /^var\((--[\w-]+)\)$/;
const SMALL_SIZE = '0.875rem';
const FONT_SIZE_DECLARATION = /font-size:\s*([^;]+);/g;

const rowOf = (
  size: number,
  lineHeight: number,
  tracking: string,
  weight: string,
): TypeValues => ({ size, lineHeight, tracking, weight });

const allSteps = (row: TypeValues): TypeRow => ({
  [TypeStep.Base]: row,
  [TypeStep.Medium]: row,
  [TypeStep.Large]: row,
});

const TYPE_TABLE: Readonly<Record<TypeRole, TypeRow>> = {
  [TypeRole.Display]: {
    [TypeStep.Base]: rowOf(40, 44, '-0.02em', '600'),
    [TypeStep.Medium]: rowOf(64, 68, '-0.025em', '600'),
    [TypeStep.Large]: rowOf(80, 84, '-0.03em', '600'),
  },
  [TypeRole.Title]: {
    [TypeStep.Base]: rowOf(32, 36, '-0.015em', '600'),
    [TypeStep.Medium]: rowOf(40, 44, '-0.02em', '600'),
    [TypeStep.Large]: rowOf(48, 52, '-0.02em', '600'),
  },
  [TypeRole.Heading]: allSteps(rowOf(24, 28, '-0.01em', '600')),
  [TypeRole.Lead]: {
    [TypeStep.Base]: rowOf(18, 26, '0', '400'),
    [TypeStep.Medium]: rowOf(20, 28, '0', '400'),
    [TypeStep.Large]: rowOf(20, 28, '0', '400'),
  },
  [TypeRole.Body]: allSteps(rowOf(16, 24, '0', '400')),
  [TypeRole.Small]: allSteps(rowOf(14, 20, '0', '400')),
  [TypeRole.Label]: allSteps(rowOf(12, 16, '0.06em', '400')),
};

const utilityBodyOf = (text: string, name: string): string =>
  new RegExp(`\\n@utility ${name} \\{\\n([\\s\\S]*?)\\n\\}\\n`).exec(
    text,
  )?.[1] ?? '';

const stepsOf = (
  text: string,
  role: TypeRole,
): Readonly<Record<TypeStep, Declarations>> => {
  const body = utilityBodyOf(text, `type-${role}`);
  const variants = Object.fromEntries(
    Array.from(body.matchAll(VARIANT_BLOCK)).map(
      ([, step = '', block = '']) => [step, declarationsIn(block)],
    ),
  );
  const base = declarationsIn(body.replace(VARIANT_BLOCK, ''));
  const medium = { ...base, ...variants[TypeStep.Medium] };
  return {
    [TypeStep.Base]: base,
    [TypeStep.Medium]: medium,
    [TypeStep.Large]: { ...medium, ...variants[TypeStep.Large] },
  };
};

const themeValueOf = (text: string, value: string): string => {
  const property = THEME_REFERENCE.exec(value)?.[1];
  return property === undefined
    ? value
    : (customPropertyOf(split(text).theme, property) ?? value);
};

const pxOfSize = (text: string, value: string): number =>
  Number(REM_SIZE.exec(themeValueOf(text, value))?.[1] ?? Number.NaN) *
  PX_PER_REM;

const pxOfLineHeight = (text: string, value: string, size: number): number => {
  const [, over = '', under = ''] = RATIO.exec(themeValueOf(text, value)) ?? [];
  return (Number(over) / Number(under)) * size;
};

const roundedPx = (px: number): number => Number(px.toFixed(PX_DECIMALS));

const typeValuesOf = (text: string, declarations: Declarations): TypeValues => {
  const size = pxOfSize(text, declarations['font-size'] ?? '');
  return {
    size: roundedPx(size),
    lineHeight: roundedPx(
      pxOfLineHeight(text, declarations['line-height'] ?? '', size),
    ),
    tracking: declarations['letter-spacing'] ?? '',
    weight: declarations['font-weight'] ?? '',
  };
};

const typeTableOf = (text: string, role: TypeRole): TypeRow => {
  const steps = stepsOf(text, role);
  return {
    [TypeStep.Base]: typeValuesOf(text, steps[TypeStep.Base]),
    [TypeStep.Medium]: typeValuesOf(text, steps[TypeStep.Medium]),
    [TypeStep.Large]: typeValuesOf(text, steps[TypeStep.Large]),
  };
};

const smallSizeProblems = (text: string): ReadonlyArray<string> => {
  const small = stepsOf(text, TypeRole.Small)[TypeStep.Base];
  const { outside } = split(text);
  return [
    ...(small['font-size'] === 'var(--text-sm)' &&
    small['line-height'] === 'var(--text-sm--line-height)'
      ? []
      : [ThemeProblem.SmallSizeNotRead]),
    ...Array.from(outside.matchAll(FONT_SIZE_DECLARATION))
      .map(([, value = '']) => value.trim())
      .filter((value) => value === SMALL_SIZE)
      .map(() => ThemeProblem.SmallSizeWritten),
  ];
};

describe('the type roles of the new look are those of the Type table (look-foundation R-01)', () => {
  it.each(Object.values(TypeRole))(
    'type-%s has the size, line height, tracking and weight of its row at each step',
    (role) => {
      expect(typeTableOf(css, role)).toEqual(TYPE_TABLE[role]);
    },
  );

  it('type-label is the mono face in capitals, with tabular figures', () => {
    expect(stepsOf(css, TypeRole.Label)[TypeStep.Base]).toMatchObject({
      'font-family': 'var(--font-mono)',
      'text-transform': 'uppercase',
      'font-variant-numeric': 'tabular-nums',
    });
  });

  it('a copy with a changed step fails the check', () => {
    const changed = css.replace(
      'font-size: 5rem;\n    line-height: calc(84 / 80);',
      'font-size: 5.5rem;\n    line-height: calc(84 / 80);',
    );
    expect(changed, 'the change did not apply').not.toBe(css);
    expect(typeTableOf(changed, TypeRole.Display)).not.toEqual(
      TYPE_TABLE[TypeRole.Display],
    );
  });
});

describe('14px has one home (look-foundation I-01)', () => {
  it('--text-sm is 14px on a line of 20px, and type-small reads the two', () => {
    expect(customPropertyOf(split(css).theme, '--text-sm')).toBe(SMALL_SIZE);
    expect(smallSizeProblems(css)).toEqual([]);
  });

  it('a copy with font-size: 0.875rem in type-small fails the check', () => {
    const changed = css.replace(
      'font-size: var(--text-sm);',
      `font-size: ${SMALL_SIZE};`,
    );
    expect(changed, 'the change did not apply').not.toBe(css);
    expect(smallSizeProblems(changed)).toEqual([
      ThemeProblem.SmallSizeNotRead,
      ThemeProblem.SmallSizeWritten,
    ]);
  });
});

const LINK_TRANSITION_UTILITY = 'transition-link';
const LINK_TRANSITION_PROPERTY = 'color, text-decoration-color';

const linkTransitionOf = (text: string): string | undefined =>
  declarationsIn(utilityBodyOf(text, LINK_TRANSITION_UTILITY))[
    'transition-property'
  ];

describe('a link transitions its colour and its underline only (look-pages R-10, D3)', () => {
  it('transition-link names color and text-decoration-color, and no outline', () => {
    expect(linkTransitionOf(css)).toBe(LINK_TRANSITION_PROPERTY);
  });

  it('takes the time and the curve of the link, as a transition class of Tailwind does', () => {
    expect(
      declarationsIn(utilityBodyOf(css, LINK_TRANSITION_UTILITY)),
    ).toMatchObject({
      'transition-duration':
        'var(--tw-duration, var(--default-transition-duration))',
    });
    expect(utilityBodyOf(css, LINK_TRANSITION_UTILITY)).toMatch(
      /transition-timing-function: var\(\s*--tw-ease,\s*var\(--default-transition-timing-function\)\s*\);/,
    );
  });

  it.each([
    ['the outline colour', `${LINK_TRANSITION_PROPERTY}, outline-color`],
    ['all the properties', 'all'],
  ])('a copy with %s fails the check', (_name, property) => {
    const changed = css.replace(
      `transition-property: ${LINK_TRANSITION_PROPERTY};`,
      `transition-property: ${property};`,
    );
    expect(changed, 'the change did not apply').not.toBe(css);
    expect(linkTransitionOf(changed)).not.toBe(LINK_TRANSITION_PROPERTY);
  });
});

const ICON_UTILITY = 'type-icon';
const ICON_TYPE: Declarations = {
  'font-size': '8.5rem',
  'line-height': '0.95',
  'letter-spacing': '-0.03em',
  'font-weight': '600',
};

describe('the type of the icon (look-pages R-09)', () => {
  it('type-icon is 8.5rem on a line of 0.95, with a tracking of -0.03em and weight 600, at every width', () => {
    expect(declarationsIn(utilityBodyOf(css, ICON_UTILITY))).toEqual(ICON_TYPE);
  });

  it('a copy at the weight 650 of the built look fails the check', () => {
    const changed = css.replace(
      'letter-spacing: -0.03em;\n  font-weight: 600;\n}',
      'letter-spacing: -0.03em;\n  font-weight: 650;\n}',
    );
    expect(changed, 'the change did not apply').not.toBe(css);
    expect(declarationsIn(utilityBodyOf(changed, ICON_UTILITY))).not.toEqual(
      ICON_TYPE,
    );
  });
});

const RADIUS_TOKEN = tokenPattern('radius');
const SPACING_TOKEN = tokenPattern('spacing');
const BLUR_TOKEN = tokenPattern('blur');

describe('the space, radius and blur tokens of the new look (look-foundation R-01)', () => {
  it('the radius steps are the frame of 16px and the pill, and no other', () => {
    expect(tokensOf(css, RADIUS_TOKEN)).toEqual({
      '2xl': '1rem',
      '4xl': 'calc(infinity * 1px)',
    });
  });

  it('the header is 52px high, with a blur of 20px', () => {
    expect(tokensOf(css, SPACING_TOKEN)).toEqual({ header: '3.25rem' });
    expect(tokensOf(css, BLUR_TOKEN)).toEqual({ header: '20px' });
  });
});

const FOCUS_SELECTOR = ":is(button, a[href], [role='button']):focus-visible";
const SLOT_SELECTOR = "[data-slot='button']";
const REDUCED_BLOCK =
  /\n@media \(prefers-reduced-motion: reduce\) \{\n((?:[^{}]*\{[^{}]*\})*)[^{}]*\}\n/;

const NESTED_INDENT = /\n {2}/g;

const unlayeredRuleOf = (text: string, selector: string): Declarations =>
  declarationsIn(ruleBodyOf(text, selector, NO_INDENT));

const reducedRuleOf = (text: string, selector: string): Declarations =>
  unlayeredRuleOf(
    `\n${REDUCED_BLOCK.exec(text)?.[1] ?? ''}`.replace(NESTED_INDENT, '\n'),
    selector,
  );

describe('the three rules with no layer (look-foundation R-04, R-05)', () => {
  it('an action shows an outline of 2px in --ring with an offset of 2px, and no ring shadow', () => {
    expect(unlayeredRuleOf(css, FOCUS_SELECTOR)).toEqual({
      outline: '2px solid var(--color-ring)',
      'outline-offset': '2px',
      '--tw-ring-shadow': '0 0 transparent',
    });
  });

  it('a button has a hit area at its centre of 44px by 44px or more', () => {
    expect(unlayeredRuleOf(css, SLOT_SELECTOR)).toEqual({
      position: 'relative',
    });
    expect(unlayeredRuleOf(css, `${SLOT_SELECTOR}::before`)).toMatchObject({
      position: 'absolute',
      top: '50%',
      left: '50%',
      'min-width': '--spacing(11)',
      'min-height': '--spacing(11)',
      translate: '-50% -50%',
    });
  });

  it('with less motion a pushed button does not move, and the default variant shows its hover fill', () => {
    expect(reducedRuleOf(css, `${SLOT_SELECTOR}:active`)).toEqual({
      translate: 'none',
    });
    expect(reducedRuleOf(css, `${SLOT_SELECTOR}.bg-primary:active`)).toEqual({
      'background-color': '--alpha(var(--color-primary) / 80%)',
    });
  });

  it.each([
    [
      'the focus rule in a layer',
      `\n${FOCUS_SELECTOR} {\n`,
      `\n@layer base {\n  ${FOCUS_SELECTOR} {\n`,
    ],
    [
      'a hit area of 40px',
      'min-width: --spacing(11);',
      'min-width: --spacing(10);',
    ],
    ['a push that moves', 'translate: none;', 'translate: 0 1px;'],
  ])('a copy with %s fails the check', (_name, from, to) => {
    const changed = css.replace(from, to);
    expect(changed, 'the change did not apply').not.toBe(css);
    expect([
      unlayeredRuleOf(changed, FOCUS_SELECTOR),
      unlayeredRuleOf(changed, `${SLOT_SELECTOR}::before`),
      reducedRuleOf(changed, `${SLOT_SELECTOR}:active`),
    ]).not.toEqual([
      unlayeredRuleOf(css, FOCUS_SELECTOR),
      unlayeredRuleOf(css, `${SLOT_SELECTOR}::before`),
      reducedRuleOf(css, `${SLOT_SELECTOR}:active`),
    ]);
  });
});

const TRANSITION_SELECTOR = `${SLOT_SELECTOR} {\n  transition-property`;
const OUTLINE_PUSH_SELECTOR = `${SLOT_SELECTOR}.bg-input\\/30:active`;
const BUTTON_TRANSITION = 'color, background-color, translate';

const transitionOfButtons = (text: string): string | undefined =>
  new RegExp(
    `\\n${TRANSITION_SELECTOR.replace(REGEX_SPECIAL, '\\$&')}:\\s*([^;]+);\\s*\\}`,
  ).exec(text)?.[1];

describe('a button shows its focus outline at once, and the outline variant has its push with less motion (look-home R-05, R-10, D4)', () => {
  it('one rule with no layer limits the transition of a button to its text, its fill and its push, so the outline does not grow from 3px and the border of focus-visible does not fade', () => {
    expect(transitionOfButtons(css)).toBe(BUTTON_TRANSITION);
  });

  it('the rule has no layer, so it wins over transition-all', () => {
    expect(css.indexOf(`\n${TRANSITION_SELECTOR}`)).toBeGreaterThan(
      css.lastIndexOf('\n}\n', css.indexOf('@layer components')),
    );
    expect(
      css
        .slice(css.indexOf('@layer components'))
        .indexOf(`\n  ${TRANSITION_SELECTOR}`),
    ).toBe(NOT_FOUND);
  });

  it('with less motion, a pushed button of the outline variant shows its hover fill, --input at 50%', () => {
    expect(reducedRuleOf(css, OUTLINE_PUSH_SELECTOR)).toEqual({
      'background-color': '--alpha(var(--color-input) / 50%)',
    });
  });

  it.each([
    [
      'the outline in the transition',
      'transition-property: color, background-color, translate;',
      'transition-property: color, background-color, translate, outline;',
    ],
    [
      'the border in the transition',
      'transition-property: color, background-color, translate;',
      'transition-property: color, background-color, border-color, translate;',
    ],
    [
      'all the properties',
      'transition-property: color, background-color, translate;',
      'transition-property: all;',
    ],
  ])('a copy with %s fails the check', (_name, from, to) => {
    const changed = css.replace(from, to);
    expect(changed, 'the change did not apply').not.toBe(css);
    expect(transitionOfButtons(changed)).not.toBe(BUTTON_TRANSITION);
  });

  it('a copy with the push fill of the outline variant at 30% fails the check', () => {
    const changed = css.replace(
      '--alpha(var(--color-input) / 50%)',
      '--alpha(var(--color-input) / 30%)',
    );
    expect(changed, 'the change did not apply').not.toBe(css);
    expect(reducedRuleOf(changed, OUTLINE_PUSH_SELECTOR)).not.toEqual(
      reducedRuleOf(css, OUTLINE_PUSH_SELECTOR),
    );
  });
});

const CONTRAST_DIGITS = 2;
const LAYOUT_MODULE = join('src', 'app', 'layout.tsx');
const GENERATED_SOURCE = readFileSync(GENERATED_BUTTON, 'utf8');
const HEADER_FILL_CLASS = 'bg-background';
const HOVER_FILL_CLASS = 'hover:bg-primary';

const alphaOfClass = (source: string, name: string): number =>
  Number(
    new RegExp(
      `(?:^|[\\s"'\`])${name.replace(REGEX_SPECIAL, '\\$&')}/(\\d+)(?=[\\s"'\`])`,
    ).exec(source)?.[1] ?? Number.NaN,
  ) / PERCENT_SCALE;

const HEADER_FILL_ALPHA = alphaOfClass(
  readFileSync(LAYOUT_MODULE, 'utf8'),
  HEADER_FILL_CLASS,
);
const HOVER_FILL_ALPHA = alphaOfClass(GENERATED_SOURCE, HOVER_FILL_CLASS);
const HEADER_TEXT: ReadonlyArray<Role> = [Role.Foreground, Role.Primary];

const onHeaderOverBlack = (
  text: string,
  role: Role,
  alpha: number = HEADER_FILL_ALPHA,
): number =>
  srgbContrastRatio(
    toSrgb(colourOf(text, role)),
    over(toSrgb(colourOf(text, Role.Background)), alpha, BLACK),
  );

const labelOnHoverFill = (
  text: string,
  alpha: number = HOVER_FILL_ALPHA,
): number =>
  srgbContrastRatio(
    toSrgb(colourOf(text, Role.PrimaryForeground)),
    over(
      toSrgb(colourOf(text, Role.Primary)),
      alpha,
      toSrgb(colourOf(text, Role.Background)),
    ),
  );

describe('the text on the header and on the hover fill keeps its contrast (look-foundation I-03)', () => {
  it.each(HEADER_TEXT)(
    '%s has 4.5:1 or more over a black picture through the fill of the header, with no blur',
    (role) => {
      expect(onHeaderOverBlack(css, role)).toBeGreaterThanOrEqual(
        TEXT_CONTRAST,
      );
    },
  );

  it('the label of Write to me has 4.5:1 or more on --primary at 80% on the paper', () => {
    expect(labelOnHoverFill(css)).toBeGreaterThanOrEqual(TEXT_CONTRAST);
  });

  it('gives the values of the Surfaces table: 10.58, 5.05, and 4.90 on the hover fill', () => {
    expect(onHeaderOverBlack(css, Role.Foreground)).toBeCloseTo(
      10.58,
      CONTRAST_DIGITS,
    );
    expect(onHeaderOverBlack(css, Role.Primary)).toBeCloseTo(
      5.05,
      CONTRAST_DIGITS,
    );
    expect(labelOnHoverFill(css)).toBeCloseTo(4.9, CONTRAST_DIGITS);
  });

  it('reads the alpha of each fill from its class: bg-background/80 in the layout, hover:bg-primary/80 in the generated button', () => {
    expect([HEADER_FILL_ALPHA, HOVER_FILL_ALPHA]).toEqual([0.8, 0.8]);
    expect(
      alphaOfClass(
        'className="fixed bg-background/60 flex"',
        HEADER_FILL_CLASS,
      ),
    ).toBe(0.6);
    expect(alphaOfClass('className="bg-background"', HEADER_FILL_CLASS)).toBe(
      Number.NaN,
    );
  });

  it('--input on the header fails, and a lighter primary fails on the hover fill', () => {
    expect(onHeaderOverBlack(css, Role.Input)).toBeLessThan(TEXT_CONTRAST);
    const changed = css.replace(
      '--color-primary: oklch(0.42 0.101 250);',
      '--color-primary: oklch(0.5 0.12 250);',
    );
    expect(changed, 'the change did not apply').not.toBe(css);
    expect(labelOnHoverFill(changed)).toBeLessThan(TEXT_CONTRAST);
  });
});

const OUTLINE_FILL_CLASS = 'bg-input';
const OUTLINE_HOVER_FILL_CLASS = 'hover:bg-input';
const OUTLINE_FILL_ALPHA = alphaOfClass(GENERATED_SOURCE, OUTLINE_FILL_CLASS);
const OUTLINE_HOVER_FILL_ALPHA = alphaOfClass(
  GENERATED_SOURCE,
  OUTLINE_HOVER_FILL_CLASS,
);
const SOLID_FILL = 1;
const LAST_PASSING_ALPHA = 0.9;

const labelOnOutlineFill = (text: string, alpha: number): number =>
  srgbContrastRatio(
    toSrgb(colourOf(text, Role.Foreground)),
    over(
      toSrgb(colourOf(text, Role.Input)),
      alpha,
      toSrgb(colourOf(text, Role.Background)),
    ),
  );

describe('the label of the copy button keeps its contrast on its fills, and its edge on the paper (look-home I-04, D1)', () => {
  it('reads the two alphas from the generated file: bg-input/30 and hover:bg-input/50', () => {
    expect([OUTLINE_FILL_ALPHA, OUTLINE_HOVER_FILL_ALPHA]).toEqual([0.3, 0.5]);
  });

  it.each([
    ['the fill', OUTLINE_FILL_ALPHA, 11.65],
    ['the hover fill', OUTLINE_HOVER_FILL_ALPHA, 8.78],
  ])(
    '--foreground on %s has 4.5:1 or more, the value of the Colour table',
    (_name, alpha, ratio) => {
      expect(labelOnOutlineFill(css, alpha)).toBeGreaterThanOrEqual(
        TEXT_CONTRAST,
      );
      expect(labelOnOutlineFill(css, alpha)).toBeCloseTo(
        ratio,
        CONTRAST_DIGITS,
      );
    },
  );

  it('the edge --input has 3:1 or more on the paper: 4.55', () => {
    expect(
      ratioOf(css, {
        foreground: Role.Input,
        background: Role.Background,
        minimum: EDGE_CONTRAST,
      }),
    ).toBeCloseTo(4.55, CONTRAST_DIGITS);
  });

  it('a solid fill of --input fails the check: 3.73, where 90% still gives 4.51', () => {
    expect(labelOnOutlineFill(css, SOLID_FILL)).toBeLessThan(TEXT_CONTRAST);
    expect(labelOnOutlineFill(css, SOLID_FILL)).toBeCloseTo(
      3.73,
      CONTRAST_DIGITS,
    );
    expect(labelOnOutlineFill(css, LAST_PASSING_ALPHA)).toBeGreaterThanOrEqual(
      TEXT_CONTRAST,
    );
  });
});

enum KeptTextToken {
  Small = 'sm',
  SmallLineHeight = 'sm--line-height',
}

const BUILT_SCALE_CLASS =
  /(?<![\w-])(?:text-(?:display|title|heading|body-lg|body|label|icon)|font-headline|font-stretch-condensed|max-w-prose)(?![\w-])/;
const TEXT_TOKEN = tokenPattern('text');
const HEADLINE_FONT = '--font-headline';
const CONDENSED_FACE =
  /@font-face\s*\{[^}]*font-family:\s*'archivo condensed fallback'/;

const outsideTests = (
  folder: string,
  paths: ReadonlyArray<string>,
): ReadonlyArray<string> => paths.filter((path) => !isTestPath(folder, path));

const builtScaleUsers = (folder: string): ReadonlyArray<string> =>
  outsideTests(folder, codeFilesHolding(folder, BUILT_SCALE_CLASS))
    .filter((path) => TYPESCRIPT_FILE.test(path))
    .map((path) => relative(folder, path));

describe('no file of src/ uses a class of the built scale (look-pages I-01, R-11)', () => {
  it('no .ts or .tsx file of src/ outside a __test__ folder holds one', () => {
    expect(builtScaleUsers(SOURCE_FOLDER)).toEqual([]);
  });

  it('finds text-body in a page, md:text-title and max-w-prose in a part, and lets through type-body and a test', () => {
    const folder = folderWith('jl-built-scale-', {
      'app/page.tsx':
        'export const Page = () => <p className="mt-4 text-body" />;',
      'components/part.tsx': "export const PART = 'md:text-title max-w-prose';",
      'components/new.tsx':
        "export const NEW = 'type-body type-lead max-w-body text-balance';",
      'app/__test__/page.test.tsx':
        "expect(classes).not.toContain('text-body');",
    });
    expect(builtScaleUsers(folder)).toEqual([
      join('app', 'page.tsx'),
      join('components', 'part.tsx'),
    ]);
  });

  it.each([
    'text-display',
    'text-heading',
    'text-body-lg',
    'text-label',
    'text-icon',
    'font-headline',
    'font-stretch-condensed',
  ])('finds %s', (name) => {
    const folder = folderWith('jl-built-class-', {
      'part.tsx': `export const PART = 'flex ${name}';`,
    });
    expect(builtScaleUsers(folder)).toEqual(['part.tsx']);
  });
});

const builtTokenProblems = (text: string): ReadonlyArray<string> => [
  ...Object.keys(tokensOf(text, TEXT_TOKEN))
    .filter(
      (name) => !Object.values(KeptTextToken).some((kept) => kept === name),
    )
    .map((name) => `${ThemeProblem.BuiltTextToken} --text-${name}`),
  ...(text.includes(HEADLINE_FONT) ? [ThemeProblem.HeadlineFont] : []),
  ...(CONDENSED_FACE.test(text) ? [ThemeProblem.CondensedFace] : []),
];

describe('the theme holds no token or face of the built scale (look-pages I-02)', () => {
  it('@theme holds --text-sm and its line height, for the generated button, and no other text token; no --font-headline and no condensed face', () => {
    expect(builtTokenProblems(css)).toEqual([]);
    expect(tokensOf(css, TEXT_TOKEN)).toEqual({
      [KeptTextToken.Small]: '0.875rem',
      [KeptTextToken.SmallLineHeight]: 'calc(20 / 14)',
    });
  });

  it.each([
    [
      '--text-display',
      '  --text-sm: 0.875rem;',
      '  --text-display: 5rem;\n  --text-sm: 0.875rem;',
      `${ThemeProblem.BuiltTextToken} --text-display`,
    ],
    [
      '--font-headline',
      '  --breakpoint-xs:',
      "  --font-headline: 'archivo', sans-serif;\n\n  --breakpoint-xs:",
      ThemeProblem.HeadlineFont,
    ],
    [
      'the condensed face',
      '@theme {',
      "@font-face {\n  font-family: 'archivo condensed fallback';\n  src: local(Arial);\n}\n\n@theme {",
      ThemeProblem.CondensedFace,
    ],
  ])(
    'a copy of globals.css with %s fails the check',
    (_name, from, to, problem) => {
      const changed = css.replace(from, to);
      expect(changed, 'the change did not apply').not.toBe(css);
      expect(builtTokenProblems(changed)).toEqual([problem]);
    },
  );
});

const FIRST_SCREEN_HOME = join('components', 'section-band.ts');
const FIRST_SCREEN_USERS: ReadonlyArray<string> = [
  join('components', 'hero-intro.tsx'),
  join('components', 'study-intro.tsx'),
  join('app', 'resume', 'page.tsx'),
  join('app', 'not-found.tsx'),
];
const FIRST_SCREEN_IMPORT =
  /import\s*\{[^}]*\bFIRST_SCREEN_BAND\b[^}]*\}\s*from\s*'[^']*\/section-band'/;
const FIRST_SCREEN_TOP = /(?<![\w-])lg:pt-32(?![\w-])/;
const OWN_HERO_INTRO =
  'export const HeroIntro = () => <section className="pt-24 pb-20 md:pb-28 lg:pt-32 lg:pb-36" />;';

const firstScreenProblems = (root: string): ReadonlyArray<string> => [
  ...FIRST_SCREEN_USERS.filter(
    (path) => !FIRST_SCREEN_IMPORT.test(readFileSync(join(root, path), 'utf8')),
  ).map((path) => `${path} ${ThemeProblem.NoFirstScreenImport}`),
  ...outsideTests(root, codeFilesHolding(root, FIRST_SCREEN_TOP))
    .map((path) => relative(root, path))
    .filter((path) => path !== FIRST_SCREEN_HOME)
    .map((path) => `${path} ${ThemeProblem.WritesFirstScreenTop}`),
];

const firstScreenFolderWith = (
  changes: Readonly<Record<string, string>>,
): string =>
  folderWith('jl-first-screen-', {
    ...Object.fromEntries(
      [FIRST_SCREEN_HOME, ...FIRST_SCREEN_USERS].map((path) => [
        path,
        readFileSync(join(SOURCE_FOLDER, path), 'utf8'),
      ]),
    ),
    ...changes,
  });

describe('one constant holds the padding of a first screen (look-pages I-03)', () => {
  it('the hero, a study, the résumé and the 404 page import FIRST_SCREEN_BAND, and no other file of src/ writes lg:pt-32', () => {
    expect(firstScreenProblems(SOURCE_FOLDER)).toEqual([]);
  });

  it('a copy of the four parts with the constant passes, and a test that names the class is let through', () => {
    expect(
      firstScreenProblems(
        firstScreenFolderWith({
          'components/__test__/hero-intro.test.tsx':
            "const OLD = ['lg:pt-32'];",
        }),
      ),
    ).toEqual([]);
  });

  it('a copy of HeroIntro that writes pt-24 lg:pt-32 in its own string fails the check', () => {
    const hero = join('components', 'hero-intro.tsx');
    expect(
      firstScreenProblems(firstScreenFolderWith({ [hero]: OWN_HERO_INTRO })),
    ).toEqual([
      `${hero} ${ThemeProblem.NoFirstScreenImport}`,
      `${hero} ${ThemeProblem.WritesFirstScreenTop}`,
    ]);
  });

  it('another part that writes lg:pt-32 fails the check', () => {
    expect(
      firstScreenProblems(
        firstScreenFolderWith({
          'components/band.tsx': "export const BAND = 'lg:pt-32';",
        }),
      ),
    ).toEqual([
      `${join('components', 'band.tsx')} ${ThemeProblem.WritesFirstScreenTop}`,
    ]);
  });
});
