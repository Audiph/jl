import { existsSync, readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Button, buttonVariants } from '../../src/components/ui/button.tsx';

enum ButtonPackage {
  BaseUi = '@base-ui/react',
  VariantAuthority = 'class-variance-authority',
  ClassNames = 'cn',
}

enum RefusedPackage {
  AnimateCss = 'tw-animate-css',
  Cli = 'shadcn',
}

enum Size {
  Default = 'default',
  Large = 'lg',
}

enum PresetProblem {
  Import = 'globals.css imports',
  DarkBlock = 'globals.css has a .dark block',
}

interface Manifest {
  readonly dependencies: Readonly<Record<string, string>>;
  readonly devDependencies: Readonly<Record<string, string>>;
  readonly imports: Readonly<Record<string, string>>;
}

interface Aliases {
  readonly components: string;
  readonly utils: string;
  readonly ui: string;
  readonly lib: string;
  readonly hooks: string;
}

interface Settings {
  readonly style: string;
  readonly tailwind: Readonly<Record<string, string | boolean>>;
  readonly aliases: Aliases;
}

const PINNED_VERSIONS: Readonly<Record<ButtonPackage, string>> = {
  [ButtonPackage.BaseUi]: '1.9.0',
  [ButtonPackage.VariantAuthority]: '0.7.1',
  [ButtonPackage.ClassNames]: '0.5.2',
};

const SHARED_CLASSES: ReadonlyArray<string> = [
  'rounded-4xl',
  'text-sm',
  'font-medium',
  'active:not-aria-[haspopup]:translate-y-px',
  'transition-all',
  'focus-visible:ring-[3px]',
  'hover:bg-primary/80',
];

const HEIGHT_OF_SIZE: Readonly<Record<Size, string>> = {
  [Size.Default]: 'h-9',
  [Size.Large]: 'h-10',
};

const OUTLINE_CLASSES: ReadonlyArray<string> = [
  'border-border',
  'bg-input/30',
  'hover:bg-input/50',
  'hover:text-foreground',
  'aria-expanded:bg-muted',
  'aria-expanded:text-foreground',
];

const GENERATED_BUTTON = 'src/components/ui/button.tsx';
const OUTLINE_VARIANT = /\n\s*outline:\s*'([^']*)'/;
const STYLESHEET = 'src/app/globals.css';
const ICON_PACKAGE = /icon|lucide/i;
const DARK_BLOCK = /(^|\n)\s*\.dark\s*\{/;
const IMPORT_LINE = /^@import\s+['"]([^'"]+)['"]/gm;
const TAILWIND_IMPORT = 'tailwindcss';
const INIT_UTILS = 'src/lib/utils.ts';
const BASE_STYLE = 'base-maia';

const manifest = JSON.parse(readFileSync('package.json', 'utf8')) as Manifest;
const settings = JSON.parse(
  readFileSync('components.json', 'utf8'),
) as Settings;
const css = readFileSync(STYLESHEET, 'utf8');
const generated = readFileSync(GENERATED_BUTTON, 'utf8');

const outlineClassesOf = (source: string): ReadonlyArray<string> =>
  (OUTLINE_VARIANT.exec(source)?.[1] ?? '').split(' ').filter(Boolean);

const packageNames = (): ReadonlyArray<string> => [
  ...Object.keys(manifest.dependencies),
  ...Object.keys(manifest.devDependencies),
];

const classesOf = (size: Size): ReadonlyArray<string> =>
  buttonVariants({ size }).split(' ');

const importsOf = (stylesheet: string): ReadonlyArray<string> =>
  Array.from(stylesheet.matchAll(IMPORT_LINE)).map(([, path = '']) => path);

const presetProblems = (stylesheet: string): ReadonlyArray<string> => [
  ...importsOf(stylesheet)
    .filter((path) => path !== TAILWIND_IMPORT)
    .map((path) => `${PresetProblem.Import} ${path}`),
  ...(DARK_BLOCK.test(stylesheet) ? [PresetProblem.DarkBlock] : []),
];

describe('the button of shadcn/ui is installed with no init (look-foundation R-02)', () => {
  it.each(Object.values(ButtonPackage))(
    '%s is a runtime dependency at one version, with no range',
    (name) => {
      expect(manifest.dependencies[name]).toBe(PINNED_VERSIONS[name]);
    },
  );

  it.each([...Object.values(RefusedPackage)])('the site has no %s', (name) => {
    expect(packageNames()).not.toContain(name);
  });

  it('the site has no icon package', () => {
    expect(packageNames().filter((name) => ICON_PACKAGE.test(name))).toEqual(
      [],
    );
  });

  it('finds an icon package', () => {
    expect(
      ['lucide-react', '@hugeicons/react', 'next'].filter((name) =>
        ICON_PACKAGE.test(name),
      ),
    ).toEqual(['lucide-react', '@hugeicons/react']);
  });

  it('globals.css imports Tailwind CSS and no preset, and has no .dark block', () => {
    expect(importsOf(css)).toEqual([TAILWIND_IMPORT]);
    expect(presetProblems(css)).toEqual([]);
  });

  it.each([
    ['an import of a preset', "@import 'tw-animate-css';\n"],
    ['a .dark block', '.dark {\n  --background: oklch(0.145 0 0);\n}\n'],
  ])('a copy with %s fails the check', (_name, added) => {
    expect(presetProblems(`${css}${added}`)).toHaveLength(1);
  });

  it('has no src/lib/utils.ts, the file that init writes', () => {
    expect(existsSync(INIT_UTILS)).toBe(false);
  });

  it('components.json names the style base-maia, the stylesheet and the aliases of package.json', () => {
    expect(settings.style).toBe(BASE_STYLE);
    expect(settings.tailwind.css).toBe(STYLESHEET);
    expect(settings.aliases).toEqual({
      components: '#components',
      utils: '#lib/utils',
      ui: '#components/ui',
      lib: '#lib',
      hooks: '#hooks',
    });
    expect(Object.keys(manifest.imports)).toEqual([
      '#components/*',
      '#lib/*',
      '#hooks/*',
    ]);
  });
});

describe('the classes of the generated button are those of the spec (look-foundation I-06)', () => {
  it.each(Object.values(Size))(
    'the default variant in the size %s holds the shared classes and its height',
    (size) => {
      expect(classesOf(size)).toEqual(
        expect.arrayContaining([...SHARED_CLASSES, HEIGHT_OF_SIZE[size]]),
      );
    },
  );

  it('the two sizes differ in height only among the classes of the list', () => {
    expect(classesOf(Size.Default)).not.toContain(HEIGHT_OF_SIZE[Size.Large]);
    expect(classesOf(Size.Large)).not.toContain(HEIGHT_OF_SIZE[Size.Default]);
  });

  it('draws a native button with the slot that the rules outside a layer select', () => {
    const html = renderToStaticMarkup(createElement(Button, null, 'Send'));
    expect(html).toMatch(/^<button [^>]*type="button"/);
    expect(html).toContain('data-slot="button"');
    expect(html).not.toContain('role=');
    expect(html).toContain('>Send</button>');
  });
});

describe('the classes of the outline variant are those of the spec (look-home I-03)', () => {
  it('the generated file gives the outline variant its edge in --border, its fills of --input at 30% and 50%, and the classes of aria-expanded', () => {
    expect(outlineClassesOf(generated)).toEqual(OUTLINE_CLASSES);
  });

  it('buttonVariants writes them for the outline variant', () => {
    expect(buttonVariants({ variant: 'outline' }).split(' ')).toEqual(
      expect.arrayContaining([...OUTLINE_CLASSES]),
    );
  });

  it('a copy with border-input in place of border-border fails the check', () => {
    const changed = generated.replace(
      "outline:\n          'border-border ",
      "outline:\n          'border-input ",
    );
    expect(changed, 'the change did not apply').not.toBe(generated);
    expect(outlineClassesOf(changed)).not.toEqual(OUTLINE_CLASSES);
  });
});
