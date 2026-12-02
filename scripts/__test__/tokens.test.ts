import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { THEME_COLOR } from '../../src/theme.ts';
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
}

enum Namespace {
  Color = 'color',
  Text = 'text',
  Radius = 'radius',
  Ease = 'ease',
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

const coloursOf = (text: string): Readonly<Record<string, string>> =>
  Object.fromEntries(
    Array.from(split(text).theme.matchAll(COLOUR_TOKEN)).map(
      ([, name = '', value = '']) => [name, value.trim()],
    ),
  );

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
  it('globals.css clears the four namespaces, writes each colour as oklch(), and writes no colour or curve outside @theme', () => {
    expect(tokenProblems(css)).toEqual([]);
  });

  it('has the 11 colour roles of the spec, and no other', () => {
    expect(Object.keys(coloursOf(css)).toSorted()).toEqual(
      Object.values(Role).toSorted(),
    );
  });

  it.each([
    ['a namespace that is not cleared', '  --radius-*: initial;\n', ''],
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
