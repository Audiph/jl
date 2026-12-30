import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PERCENT_SCALE } from '../../src/numbers.ts';
import { ThemeColor } from '../../src/theme.ts';
import { isTestPath, SOURCE_FOLDER } from '../check-coverage.ts';
import {
  filesIn,
  folderWith,
  GENERATED_BUTTON,
  NOT_FOUND,
  temporaryFolder,
} from './helpers/files.ts';
import {
  contrastRatio,
  type Oklch,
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
  Card = 'card',
  Input = 'input',
  Primary = 'primary',
  PrimaryForeground = 'primary-foreground',
  Ring = 'ring',
  Border = 'border',
  ImageEdge = 'image-edge',
}

enum Theme {
  Light = 'light',
  Dark = 'dark',
}

enum Namespace {
  Color = 'color',
  Text = 'text',
  Radius = 'radius',
  Ease = 'ease',
  Container = 'container',
}

enum Container {
  Column = 'column',
  Measure = 'measure',
  Page = 'page',
  Lead = 'lead',
  Body = 'body',
}

enum ThemeProblem {
  NoDarkValue = 'the dark block has no value for',
  NameOutsideTable = 'the dark block sets a name that is not a role with a literal value:',
  DarkCustomVariant = 'globals.css holds the custom variant dark',
  SchemeRules = 'globals.css does not hold one rule of prefers-color-scheme',
  UsesDarkVariant = 'uses the variant dark:',
  SetsDarkClass = 'sets the class dark',
  BodySizeNotRead = 'type-body does not read --text-sm and its line height',
  BodySizeWritten = 'a type rule writes the font-size of --text-sm',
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

interface ThemedPair extends ColourPair {
  readonly theme: Theme;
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
const SCHEME_OF_THE_BROWSER =
  /\(prefers-color-scheme: dark\)|colorScheme: 'light dark'/g;
const DARK_CUSTOM_VARIANT = '@custom-variant dark';
const DARK_OPENING =
  '  @media screen and (prefers-color-scheme: dark) {\n    :root {\n';
const DARK_END = '\n    }\n  }\n';
const COLOUR_REFERENCE = /^var\(--color-([\w-]+)\)$/;
const GENERATED_FOLDER = join('src', 'components', 'ui');
const TYPESCRIPT_FILE = /\.tsx?$/;
const COLOUR_SCHEME_QUERY = /prefers-color-scheme/g;
const ONE_RULE = 1;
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
const DEFAULT_CURVE = 'var(--ease-standard)';
const REM_VALUE = /^\d+(\.\d+)?rem$/;
const XS_BREAKPOINT = '25rem';
const SM_BREAKPOINT = '35rem';

const TEXT_GROUNDS: ReadonlyArray<Role> = [
  Role.Background,
  Role.Card,
  Role.Muted,
];

const PAIRS: ReadonlyArray<ColourPair> = [
  ...[Role.Foreground, Role.MutedForeground].flatMap((foreground) =>
    TEXT_GROUNDS.map((background) => ({
      foreground,
      background,
      minimum: TEXT_CONTRAST,
    })),
  ),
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

const THEMES: ReadonlyArray<Theme> = Object.values(Theme);

const THEMED_PAIRS: ReadonlyArray<ThemedPair> = THEMES.flatMap((theme) =>
  PAIRS.map((pair) => ({ ...pair, theme })),
);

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

interface DarkSplit {
  readonly block: string;
  readonly rest: string;
}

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

const splitDark = (text: string): DarkSplit => {
  const start = text.indexOf(DARK_OPENING);
  const end = start === NOT_FOUND ? NOT_FOUND : text.indexOf(DARK_END, start);
  return end === NOT_FOUND
    ? { block: '', rest: text }
    : {
        block: text.slice(start + DARK_OPENING.length, end),
        rest: text.slice(0, start) + text.slice(end + DARK_END.length),
      };
};

const darkDeclarationsOf = (text: string): Declarations =>
  declarationsIn(splitDark(text).block);

const colourName = (role: string): string => `--color-${role}`;

const colourTokensOf = (text: string, theme: Theme): Declarations => ({
  ...Object.fromEntries(
    Object.entries(coloursOf(text)).map(([role, value]) => [
      colourName(role),
      value,
    ]),
  ),
  ...(theme === Theme.Dark ? darkDeclarationsOf(text) : {}),
});

const isReference = (value: string): boolean => COLOUR_REFERENCE.test(value);

const literalRolesOf = (text: string): ReadonlyArray<string> =>
  Object.entries(coloursOf(text))
    .filter(([role, value]) => role !== Role.ImageEdge && !isReference(value))
    .map(([role]) => colourName(role));

const darkBlockProblems = (text: string): ReadonlyArray<string> => {
  const roles = literalRolesOf(text);
  const names = Object.keys(darkDeclarationsOf(text));
  return [
    ...roles
      .filter((role) => !names.includes(role))
      .map((role) => `${ThemeProblem.NoDarkValue} ${role}`),
    ...names
      .filter((name) => !roles.includes(name))
      .map((name) => `${ThemeProblem.NameOutsideTable} ${name}`),
  ];
};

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
    ...THEMES.flatMap((name) => Object.entries(colourTokensOf(text, name)))
      .filter(([, value]) => !value.startsWith('oklch(') && !isReference(value))
      .map(
        ([name, value]) => `${ThemeProblem.ColourNotOklch} ${name}: ${value}`,
      )
      .filter((problem, index, all) => all.indexOf(problem) === index),
    ...FORBIDDEN_OUTSIDE_THEME.filter((pattern) =>
      pattern.test(splitDark(outside).rest),
    ).map((pattern) => `${ThemeProblem.ValueOutsideTheme} ${pattern}`),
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

const colourOf = (
  text: string,
  role: string,
  theme: Theme = Theme.Light,
): Oklch => {
  const value = colourTokensOf(text, theme)[colourName(role)];
  if (value === undefined) throw new Error(`${colourName(role)} is missing`);
  const reference = COLOUR_REFERENCE.exec(value)?.[1];
  return reference === undefined
    ? parseOklch(value)
    : colourOf(text, reference, theme);
};

interface TranslucentFill {
  readonly label: Role;
  readonly fill: Role;
  readonly alpha: number;
}

const contrastOnFill = (
  text: string,
  theme: Theme,
  { label, fill, alpha }: TranslucentFill,
): number =>
  srgbContrastRatio(
    toSrgb(colourOf(text, label, theme)),
    over(
      toSrgb(colourOf(text, fill, theme)),
      alpha,
      toSrgb(colourOf(text, Role.Background, theme)),
    ),
  );

const ratioOf = (text: string, pair: ThemedPair): number =>
  contrastRatio(
    colourOf(text, pair.foreground, pair.theme),
    colourOf(text, pair.background, pair.theme),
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
  it('globals.css clears the five namespaces, writes each colour as oklch() or as another role, and writes no colour or curve outside @theme and the dark block', () => {
    expect(tokenProblems(css)).toEqual([]);
  });

  it('has the 10 colour roles of the Colour table and the image edge of the built frames, and no other: no --color-accent', () => {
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
      '--color-card: oklch(0.978 0.003 250);',
      '--color-card: #f7f9fb;',
      `${ThemeProblem.ColourNotOklch} --color-card: #f7f9fb`,
    ],
    [
      'a dark colour that is not oklch()',
      '--color-card: oklch(0.18 0.005 250);',
      '--color-card: #101214;',
      `${ThemeProblem.ColourNotOklch} --color-card: #101214`,
    ],
    [
      'a colour outside @theme',
      'background-color: --alpha(var(--color-primary) / 15%);',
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

describe('the container scale holds the column, its measure, and the three containers of the built look (index-foundation R-05, tokens-followup I-01)', () => {
  it('clears the scale first, then names only the column of 43rem, the measure of 34em, and the built 75rem, 36rem and 30rem', () => {
    expect(containerProblems(css)).toEqual([]);
    expect(tokensOf(css, CONTAINER_TOKEN)).toEqual({
      [Container.Column]: '43rem',
      [Container.Measure]: '34em',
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

const scrollPaddingOf = (text: string): Declarations =>
  Object.fromEntries(
    Object.entries(declarationsIn(BASE_HTML_RULE.exec(text)?.[1] ?? '')).filter(
      ([property]) => property.startsWith('scroll-padding'),
    ),
  );

const SCROLL_PADDING: Declarations = {
  'scroll-padding-top': '--spacing(6)',
  'scroll-padding-bottom': '--spacing(2)',
};

describe('a hash link stops 24px below the top, and a focus ring at the lower edge is whole (index-foundation R-15, R-20)', () => {
  it('the html rule of @layer base has a scroll padding of 24px at the top and 8px at the bottom', () => {
    expect(scrollPaddingOf(css)).toEqual(SCROLL_PADDING);
  });

  it.each([
    ['the 60px of the fixed header', '--spacing(6)', '--spacing(15)'],
    [
      'no space at the bottom',
      '    scroll-padding-bottom: --spacing(2);\n',
      '',
    ],
  ])('a copy with %s fails the check', (_name, from, to) => {
    const changed = css.replace(from, to);
    expect(changed, 'the change did not apply').not.toBe(css);
    expect(scrollPaddingOf(changed)).not.toEqual(SCROLL_PADDING);
  });
});

describe('each breakpoint is in rem (tokens-followup I-03)', () => {
  it('defines xs as 25rem for the top row and sm as 35rem for the column, and no other (index-foundation R-07)', () => {
    expect(tokensOf(css, BREAKPOINT_TOKEN)).toEqual({
      xs: XS_BREAKPOINT,
      sm: SM_BREAKPOINT,
    });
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

interface ThemedRole {
  readonly role: Role;
  readonly light: string;
  readonly dark: string;
}

const COLOUR_TABLE: ReadonlyArray<ThemedRole> = [
  { role: Role.Background, light: '0.992 0.002', dark: '0.155 0.004' },
  { role: Role.Foreground, light: '0.22 0.012', dark: '0.93 0.004' },
  { role: Role.MutedForeground, light: '0.5 0.012', dark: '0.68 0.01' },
  { role: Role.Muted, light: '0.965 0.003', dark: '0.205 0.005' },
  { role: Role.Card, light: '0.978 0.003', dark: '0.18 0.005' },
  { role: Role.Border, light: '0.925 0.004', dark: '0.26 0.006' },
  { role: Role.Input, light: '0.62 0.01', dark: '0.52 0.01' },
  { role: Role.Primary, light: '0.4 0.1', dark: '0.74 0.09' },
];

const HUE = 250;

describe('each role has the two values of the Colour table (index-foundation R-01, I-01)', () => {
  it.each(COLOUR_TABLE)(
    '$role is $light and $dark',
    ({ role, light, dark }) => {
      expect(coloursOf(css)[role]).toBe(`oklch(${light} ${HUE})`);
      expect(darkDeclarationsOf(css)[colourName(role)]).toBe(
        `oklch(${dark} ${HUE})`,
      );
    },
  );

  it('the label on the ink reads the page, and the ring reads the ink, so the two follow the theme', () => {
    expect(coloursOf(css)[Role.PrimaryForeground]).toBe(
      'var(--color-background)',
    );
    expect(coloursOf(css)[Role.Ring]).toBe('var(--color-primary)');
  });

  it('the dark block has a value for each role with a literal value, apart from the edge of a built frame, and sets no other name', () => {
    expect(darkBlockProblems(css)).toEqual([]);
  });

  it.each([
    [
      'no dark --color-card',
      '      --color-card: oklch(0.18 0.005 250);\n',
      '',
      `${ThemeProblem.NoDarkValue} --color-card`,
    ],
    [
      'a dark --color-ring, which reads the ink',
      '      --color-card: oklch(0.18 0.005 250);\n',
      '      --color-card: oklch(0.18 0.005 250);\n      --color-ring: oklch(0.7 0.01 250);\n',
      `${ThemeProblem.NameOutsideTable} --color-ring`,
    ],
  ])('a copy with %s fails the check', (_name, from, to, problem) => {
    const changed = css.replace(from, to);
    expect(changed, 'the change did not apply').not.toBe(css);
    expect(darkBlockProblems(changed)).toEqual([problem]);
  });

  it('the dark block is for a screen only, so a print has the light values (R-03)', () => {
    const changed = css.replace(
      '@media screen and (prefers-color-scheme: dark)',
      '@media (prefers-color-scheme: dark)',
    );
    expect(changed, 'the change did not apply').not.toBe(css);
    expect(darkBlockProblems(changed)).toHaveLength(COLOUR_TABLE.length);
  });
});

describe('the colour pairs meet WCAG 2 AA in each theme (index-foundation I-02)', () => {
  it.each(THEMED_PAIRS)(
    '$theme: $foreground on $background is $minimum:1 or more',
    (pair) => {
      expect(ratioOf(css, pair)).toBeGreaterThanOrEqual(pair.minimum);
    },
  );

  it('a copy with a dark --color-muted-foreground of 0.5 fails on the page', () => {
    const changed = css.replace(
      '--color-muted-foreground: oklch(0.68 0.01 250);',
      '--color-muted-foreground: oklch(0.5 0.012 250);',
    );
    expect(changed, 'the change did not apply').not.toBe(css);
    expect(
      ratioOf(changed, {
        theme: Theme.Dark,
        foreground: Role.MutedForeground,
        background: Role.Background,
        minimum: TEXT_CONTRAST,
      }),
    ).toBeLessThan(TEXT_CONTRAST);
  });
});

const CONTRAST_BLOCK =
  /\n {2}@media \(prefers-contrast: more\) \{\n {4}:root \{\n([^{}]*)\}/;
const MORE_CONTRAST: Declarations = {
  '--color-border': 'var(--color-input)',
  '--color-muted-foreground': 'var(--color-foreground)',
};

const moreContrastOf = (text: string): Declarations =>
  declarationsIn(CONTRAST_BLOCK.exec(text)?.[1] ?? '');

describe('more contrast (index-foundation R-04)', () => {
  it('a hairline reads --input and the quiet text reads --foreground, of the theme that applies', () => {
    expect(moreContrastOf(css)).toEqual(MORE_CONTRAST);
  });

  it('the block comes after the dark block, so it wins in the dark theme', () => {
    expect(css.search(CONTRAST_BLOCK)).toBeGreaterThan(
      css.indexOf(DARK_OPENING),
    );
    expect(css.indexOf(DARK_OPENING)).toBeGreaterThan(NOT_FOUND);
  });
});

const PERCENT_OF_SELECTION = 15;
const SELECTION_ALPHA = PERCENT_OF_SELECTION / PERCENT_SCALE;
const SELECTION: Declarations = {
  'background-color': `--alpha(var(--color-primary) / ${PERCENT_OF_SELECTION}%)`,
};
const DEMO_SELECTION_ALPHA = 0.22;

const onSelection = (
  text: string,
  theme: Theme,
  label: Role,
  alpha: number = SELECTION_ALPHA,
): number => contrastOnFill(text, theme, { label, fill: Role.Primary, alpha });

describe('selected text (index-foundation R-19, I-02)', () => {
  it('has the ink at 15% behind it, and keeps its own colour', () => {
    expect(declarationsIn(ruleBodyOf(css, '::selection', ANY_INDENT))).toEqual(
      SELECTION,
    );
  });

  it.each(
    THEMES.flatMap((theme) =>
      [Role.Foreground, Role.MutedForeground].map((role) => ({ theme, role })),
    ),
  )('$theme: $role has 4.5:1 or more on it', ({ theme, role }) => {
    expect(onSelection(css, theme, role)).toBeGreaterThanOrEqual(TEXT_CONTRAST);
  });

  it('the 22% of the demo page fails for the quiet text in the light theme', () => {
    expect(
      onSelection(css, Theme.Light, Role.MutedForeground, DEMO_SELECTION_ALPHA),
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

const themeSelectionProblems = (
  text: string,
  folder: string,
): ReadonlyArray<string> => [
  ...(text.includes(DARK_CUSTOM_VARIANT)
    ? [ThemeProblem.DarkCustomVariant]
    : []),
  ...(Array.from(text.matchAll(COLOUR_SCHEME_QUERY)).length === ONE_RULE
    ? []
    : [ThemeProblem.SchemeRules]),
  ...codeFilesHolding(folder, DARK_VARIANT)
    .filter((path) => !isGenerated(path))
    .map((path) => `${path} ${ThemeProblem.UsesDarkVariant}`),
  ...filesIn(folder)
    .filter((path) => TYPESCRIPT_FILE.test(path))
    .filter((path) =>
      DARK_CLASS.test(
        readFileSync(path, 'utf8').replaceAll(SCHEME_OF_THE_BROWSER, ''),
      ),
    )
    .map((path) => `${path} ${ThemeProblem.SetsDarkClass}`),
];

const emptyFolder = (): string => temporaryFolder('jl-dark-');

describe('only the system selects a theme (index-foundation I-03)', () => {
  it('no file of src/ outside the generated folder uses dark:, no file sets the class dark, and globals.css has one prefers-color-scheme rule and no custom variant', () => {
    expect(themeSelectionProblems(css, SOURCE_FOLDER)).toEqual([]);
  });

  it.each([
    [
      '@custom-variant dark',
      `${css}\n@custom-variant dark (&:is(.dark *));\n`,
      ThemeProblem.DarkCustomVariant,
    ],
    [
      'a second prefers-color-scheme rule',
      `${css}\n@media (prefers-color-scheme: light) {\n}\n`,
      ThemeProblem.SchemeRules,
    ],
    [
      'no prefers-color-scheme rule',
      splitDark(css).rest,
      ThemeProblem.SchemeRules,
    ],
  ])('a copy with %s fails the check', (_name, changed, problem) => {
    expect(changed, 'the change did not apply').not.toBe(css);
    expect(themeSelectionProblems(changed, emptyFolder())).toEqual([problem]);
  });

  it('a component with a dark: class fails the check, and so does one that sets the class dark', () => {
    const folder = emptyFolder();
    writeFileSync(
      join(folder, 'band.tsx'),
      'export const Band = () => <section className="dark py-8" />;',
    );
    writeFileSync(
      join(folder, 'part.tsx'),
      "export const PART = 'dark:bg-muted https://thrudark.com/';",
    );
    expect(themeSelectionProblems(css, folder)).toEqual([
      `${join(folder, 'part.tsx')} ${ThemeProblem.UsesDarkVariant}`,
      `${join(folder, 'band.tsx')} ${ThemeProblem.SetsDarkClass}`,
    ]);
  });

  it('the page tells the browser that it has the two schemes', () => {
    expect(declarationsIn(BASE_HTML_RULE.exec(css)?.[1] ?? '')).toMatchObject({
      'color-scheme': 'light dark',
    });
  });
});

const COLOUR_OF_THEME: Readonly<Record<Theme, ThemeColor>> = {
  [Theme.Light]: ThemeColor.Light,
  [Theme.Dark]: ThemeColor.Dark,
};

describe('each ThemeColor is the page colour of its theme (index-foundation I-04)', () => {
  it.each(THEMES)('%s is the sRGB hex of --color-background', (theme) => {
    expect(COLOUR_OF_THEME[theme]).toBe(
      toHex(colourOf(css, Role.Background, theme)),
    );
  });

  it.each([
    [Theme.Light, 'oklch(0.992 0.002 250)', 'oklch(0.985 0.003 250)'],
    [Theme.Dark, 'oklch(0.155 0.004 250)', 'oklch(0.2 0.004 250)'],
  ])(
    'a copy with another %s page colour fails the check',
    (theme, from, to) => {
      const changed = css.replace(from, to);
      expect(changed, 'the change did not apply').not.toBe(css);
      expect(toHex(colourOf(changed, Role.Background, theme))).not.toBe(
        COLOUR_OF_THEME[theme],
      );
    },
  );
});

const customPropertyOf = (text: string, name: string): string | undefined =>
  new RegExp(`${name}:\\s*([^;]+);`).exec(text)?.[1]?.trim();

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

describe('without intro-play a first screen is complete (hero I-06)', () => {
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

const LINE_KEYFRAMES =
  /@keyframes line-extend\s*\{((?:[^{}]*\{[^{}]*\})*)[^{}]*\}/;
const KEYFRAME_STEP = /(from|to)\s*\{\s*transform:\s*([^;]+);\s*\}/g;
const LAYER_INDENT = ' {2}';
const FIRST_SCREEN_RULE = '.intro-play .intro-line .line-rule';
const PENDING_RULE = '.line-pending .line-rule';
const PLAY_RULE = '.line-play .line-rule';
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

const HIGHLIGHT_RULE = '.row-highlight';
const HIGHLIGHT_SHOWN_RULE = `${HIGHLIGHT_RULE}[data-shown]`;
const HIGHLIGHT_PLACED_RULE = `${HIGHLIGHT_RULE}[data-placed]`;
const LAYER_REDUCED_BLOCK =
  /\n {2}@media \(prefers-reduced-motion: reduce\) \{\n((?:[^{}]*\{[^{}]*\})*)[^{}]*\}/;
const REDUCED_INDENT = ' {4}';
const WHITE_SPACE = /\s+/g;

interface HighlightRules {
  readonly rest: Declarations;
  readonly shown: Declarations;
  readonly placed: Declarations;
  readonly lessMotion: Declarations;
}

const onOneLine = (declarations: Declarations): Declarations =>
  Object.fromEntries(
    Object.entries(declarations).map(([property, value]) => [
      property,
      value.replace(WHITE_SPACE, ' '),
    ]),
  );

const highlightRulesOf = (text: string): HighlightRules => ({
  rest: onOneLine(layerRuleOf(text, HIGHLIGHT_RULE)),
  shown: layerRuleOf(text, HIGHLIGHT_SHOWN_RULE),
  placed: layerRuleOf(text, HIGHLIGHT_PLACED_RULE),
  lessMotion: declarationsIn(
    ruleBodyOf(
      `\n${LAYER_REDUCED_BLOCK.exec(text)?.[1] ?? ''}`,
      HIGHLIGHT_RULE,
      REDUCED_INDENT,
    ),
  ),
});

const HIGHLIGHT_RULES: HighlightRules = {
  rest: {
    position: 'absolute',
    top: '0',
    'inset-inline': '--spacing(-3)',
    'z-index': '-1',
    height: 'var(--row-height, 0)',
    'border-radius': 'var(--radius-row)',
    'background-color': 'var(--color-muted)',
    opacity: '0',
    transform: 'translateY(var(--row-top, 0))',
    'pointer-events': 'none',
    transition:
      'opacity 150ms var(--ease-standard), transform 200ms var(--ease-out), height 200ms var(--ease-out)',
  },
  shown: { opacity: '1' },
  placed: { transition: 'none' },
  lessMotion: { transition: 'opacity 150ms var(--ease-standard)' },
};

describe('the highlight of a row (index-home R-04, R-05, I-03)', () => {
  it('is --muted with a corner of 10px, 12px wider than the row on each side, behind the rows, takes no pointer event, fades in 150ms, and moves and changes its height in 200ms on --ease-out. With less motion only its opacity has a transition', () => {
    expect(highlightRulesOf(css)).toEqual(HIGHLIGHT_RULES);
  });

  it.each([
    ['no pointer-events', '    pointer-events: none;\n', ''],
    [
      'the two transitions of a movement only while it shows, the first form of the scratch copy',
      '  .row-highlight[data-shown] {\n    opacity: 1;',
      '  .row-highlight[data-shown] {\n    opacity: 1;\n    transition: transform 200ms var(--ease-out);',
    ],
    [
      'transitions that run while it gets its position',
      '  .row-highlight[data-placed] {\n    transition: none;',
      '  .row-highlight[data-placed] {\n    opacity: 0;',
    ],
    [
      'a movement with less motion',
      '    .row-highlight {\n      transition: opacity 150ms var(--ease-standard);',
      '    .row-highlight {\n      transition: transform 200ms var(--ease-out);',
    ],
  ])('a copy with %s fails the check', (_name, from, to) => {
    const changed = css.replace(from, to);
    expect(changed, 'the change did not apply').not.toBe(css);
    expect(highlightRulesOf(changed)).not.toEqual(HIGHLIGHT_RULES);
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

  it('prints in the light scheme, so the browser draws no part of a dark page (index-foundation R-03)', () => {
    expect(declarationsIn(declarationsOf(printRulesOf(css), ':root'))).toEqual({
      'color-scheme': 'light',
    });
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
  Value = 'value',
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
const BODY_SIZE = '0.9375rem';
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
  [TypeRole.Body]: allSteps(rowOf(15, 24, '0', '400')),
  [TypeRole.Value]: allSteps(rowOf(13, 24, '0', '400')),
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

const bodySizeProblems = (text: string): ReadonlyArray<string> => {
  const body = stepsOf(text, TypeRole.Body)[TypeStep.Base];
  const { outside } = split(text);
  return [
    ...(body['font-size'] === 'var(--text-sm)' &&
    body['line-height'] === 'var(--text-sm--line-height)'
      ? []
      : [ThemeProblem.BodySizeNotRead]),
    ...Array.from(outside.matchAll(FONT_SIZE_DECLARATION))
      .map(([, value = '']) => value.trim())
      .filter((value) => value === BODY_SIZE)
      .map(() => ThemeProblem.BodySizeWritten),
  ];
};

describe('the type roles are those of the Type table, and of the built look until index-pages (index-foundation R-05)', () => {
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

  it('type-value is the mono face with tabular figures, on one line, and not in capitals', () => {
    const value = stepsOf(css, TypeRole.Value)[TypeStep.Base];
    expect(value).toMatchObject({
      'font-family': 'var(--font-mono)',
      'font-variant-numeric': 'tabular-nums',
      'white-space': 'nowrap',
    });
    expect(value).not.toHaveProperty('text-transform');
  });

  it('no type-small is left', () => {
    expect(css).not.toContain('type-small');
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

describe('15px has one home (index-foundation I-05)', () => {
  it('--text-sm is 15px on a line of 24px, for the generated button, and type-body reads the two', () => {
    expect(customPropertyOf(split(css).theme, '--text-sm')).toBe(BODY_SIZE);
    expect(bodySizeProblems(css)).toEqual([]);
  });

  it('a copy with font-size: 0.9375rem in type-body fails the check', () => {
    const changed = css.replace(
      'font-size: var(--text-sm);',
      `font-size: ${BODY_SIZE};`,
    );
    expect(changed, 'the change did not apply').not.toBe(css);
    expect(bodySizeProblems(changed)).toEqual([
      ThemeProblem.BodySizeNotRead,
      ThemeProblem.BodySizeWritten,
    ]);
  });
});

const UNDERLINE_UTILITY = 'link-underline';

describe('the underline of a link in text (index-foundation R-18)', () => {
  it('is 1px thick, 3px below the text', () => {
    expect(declarationsIn(utilityBodyOf(css, UNDERLINE_UTILITY))).toEqual({
      'text-decoration-thickness': '1px',
      'text-underline-offset': '3px',
    });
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

describe('the corners (index-foundation, the stores table)', () => {
  it('are 6px for a link, 8px for a panel, 10px for a row and 14px for a box, with the frame of 16px of the built look and the pill', () => {
    expect(tokensOf(css, RADIUS_TOKEN)).toEqual({
      link: '0.375rem',
      panel: '0.5rem',
      row: '0.625rem',
      box: '0.875rem',
      '2xl': '1rem',
      '4xl': 'calc(infinity * 1px)',
    });
  });

  it('no token of the fixed header is left', () => {
    expect(tokensOf(css, SPACING_TOKEN)).toEqual({});
    expect(css).not.toContain('--blur-');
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

  it('a push scales a button to 0.97, with no move of 1px and no change of its fill (index-foundation R-11)', () => {
    expect(unlayeredRuleOf(css, `${SLOT_SELECTOR}:active`)).toEqual({
      scale: '0.97',
      translate: 'none',
    });
  });

  it('with less motion a pushed button does not move, and the default variant shows its hover fill', () => {
    expect(reducedRuleOf(css, `${SLOT_SELECTOR}:active`)).toEqual({
      scale: 'none',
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
    ['a push that moves with less motion', 'scale: none;', 'scale: 0.97;'],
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
const BUTTON_TRANSITION: Declarations = {
  'transition-property': 'color, background-color, scale',
  'transition-duration': '150ms',
  'transition-timing-function':
    'var(--ease-standard), var(--ease-standard), var(--ease-out)',
};

const transitionOfButtons = (text: string): Declarations => {
  const start = text.indexOf(`\n${TRANSITION_SELECTOR}`);
  return start === NOT_FOUND
    ? {}
    : unlayeredRuleOf(text.slice(start), SLOT_SELECTOR);
};

describe('a button shows its focus outline at once, and the outline variant has its push with less motion (look-home R-05, R-10, D4)', () => {
  it('one rule with no layer limits the transition of a button to its text and its fill on ease and its scale on --ease-out, 150ms each, so the outline does not grow from 3px and the border of focus-visible does not fade', () => {
    expect(transitionOfButtons(css)).toEqual(BUTTON_TRANSITION);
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
      'transition-property: color, background-color, scale;',
      'transition-property: color, background-color, scale, outline;',
    ],
    [
      'the border in the transition',
      'transition-property: color, background-color, scale;',
      'transition-property: color, background-color, border-color, scale;',
    ],
    [
      'all the properties',
      'transition-property: color, background-color, scale;',
      'transition-property: all;',
    ],
  ])('a copy with %s fails the check', (_name, from, to) => {
    const changed = css.replace(from, to);
    expect(changed, 'the change did not apply').not.toBe(css);
    expect(transitionOfButtons(changed)).not.toEqual(BUTTON_TRANSITION);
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
const GENERATED_SOURCE = readFileSync(GENERATED_BUTTON, 'utf8');
const HOVER_FILL_CLASS = 'hover:bg-primary';

const alphaOfClass = (source: string, name: string): number =>
  Number(
    new RegExp(
      `(?:^|[\\s"'\`])${name.replace(REGEX_SPECIAL, '\\$&')}/(\\d+)(?=[\\s"'\`])`,
    ).exec(source)?.[1] ?? Number.NaN,
  ) / PERCENT_SCALE;

const HOVER_FILL_ALPHA = alphaOfClass(GENERATED_SOURCE, HOVER_FILL_CLASS);
const labelOnHoverFill = (text: string, theme: Theme): number =>
  contrastOnFill(text, theme, {
    label: Role.PrimaryForeground,
    fill: Role.Primary,
    alpha: HOVER_FILL_ALPHA,
  });

describe('the label of Write to me keeps its contrast on the hover fill (index-foundation I-02)', () => {
  it('reads the alpha from the class hover:bg-primary/80 of the generated button', () => {
    expect(HOVER_FILL_ALPHA).toBe(0.8);
    expect(alphaOfClass('className="hover:bg-primary"', HOVER_FILL_CLASS)).toBe(
      Number.NaN,
    );
  });

  it.each(THEMES)('%s: has 4.5:1 or more', (theme) => {
    expect(labelOnHoverFill(css, theme)).toBeGreaterThanOrEqual(TEXT_CONTRAST);
  });

  it('a lighter ink fails in the light theme', () => {
    const changed = css.replace(
      '--color-primary: oklch(0.4 0.1 250);',
      '--color-primary: oklch(0.5 0.12 250);',
    );
    expect(changed, 'the change did not apply').not.toBe(css);
    expect(labelOnHoverFill(changed, Theme.Light)).toBeLessThan(TEXT_CONTRAST);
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

const labelOnOutlineFill = (
  text: string,
  theme: Theme,
  alpha: number,
): number =>
  contrastOnFill(text, theme, {
    label: Role.Foreground,
    fill: Role.Input,
    alpha,
  });

describe('the label of the copy button keeps its contrast on its fills, and its edge on the page (look-home I-04, index-foundation I-02)', () => {
  it('reads the two alphas from the generated file: bg-input/30 and hover:bg-input/50', () => {
    expect([OUTLINE_FILL_ALPHA, OUTLINE_HOVER_FILL_ALPHA]).toEqual([0.3, 0.5]);
  });

  it.each(
    THEMES.flatMap((theme) =>
      [OUTLINE_FILL_ALPHA, OUTLINE_HOVER_FILL_ALPHA].map((alpha) => ({
        theme,
        alpha,
      })),
    ),
  )(
    '$theme: --foreground on --input at $alpha has 4.5:1 or more',
    ({ theme, alpha }) => {
      expect(labelOnOutlineFill(css, theme, alpha)).toBeGreaterThanOrEqual(
        TEXT_CONTRAST,
      );
    },
  );

  it('the lowest of the two themes on the hover fill is 9.19', () => {
    expect(
      Math.min(
        ...THEMES.map((theme) =>
          labelOnOutlineFill(css, theme, OUTLINE_HOVER_FILL_ALPHA),
        ),
      ),
    ).toBeCloseTo(9.19, CONTRAST_DIGITS);
  });

  it('a solid fill of --input fails the check in the dark theme', () => {
    expect(labelOnOutlineFill(css, Theme.Dark, SOLID_FILL)).toBeLessThan(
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
      [KeptTextToken.Small]: BODY_SIZE,
      [KeptTextToken.SmallLineHeight]: 'calc(24 / 15)',
    });
  });

  it.each([
    [
      '--text-display',
      `  --text-sm: ${BODY_SIZE};`,
      `  --text-display: 5rem;\n  --text-sm: ${BODY_SIZE};`,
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
  join('components', 'study-intro.tsx'),
  join('app', 'resume', 'page.tsx'),
  join('app', 'not-found.tsx'),
];
const FIRST_SCREEN_IMPORT =
  /import\s*\{[^}]*\bFIRST_SCREEN_BAND\b[^}]*\}\s*from\s*'[^']*\/section-band'/;
const FIRST_SCREEN_TOP = /(?<![\w-])lg:pt-32(?![\w-])/;
const OWN_STUDY_INTRO =
  'export const StudyIntro = () => <section className="pt-24 pb-20 md:pb-28 lg:pt-32 lg:pb-36" />;';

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
  it('a study, the résumé and the 404 page import FIRST_SCREEN_BAND, and no other file of src/ writes lg:pt-32', () => {
    expect(firstScreenProblems(SOURCE_FOLDER)).toEqual([]);
  });

  it('a copy of the three parts with the constant passes, and a test that names the class is let through', () => {
    expect(
      firstScreenProblems(
        firstScreenFolderWith({
          'components/__test__/study-intro.test.tsx':
            "const OLD = ['lg:pt-32'];",
        }),
      ),
    ).toEqual([]);
  });

  it('a copy of StudyIntro that writes pt-24 lg:pt-32 in its own string fails the check', () => {
    const study = join('components', 'study-intro.tsx');
    expect(
      firstScreenProblems(firstScreenFolderWith({ [study]: OWN_STUDY_INTRO })),
    ).toEqual([
      `${study} ${ThemeProblem.NoFirstScreenImport}`,
      `${study} ${ThemeProblem.WritesFirstScreenTop}`,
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
