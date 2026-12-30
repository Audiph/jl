import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

enum ExampleFile {
  App = 'src/app/example.tsx',
  AppModule = 'src/example.ts',
  Component = 'src/components/example.tsx',
  Picture = 'src/components/picture.tsx',
  OtherPicture = 'src/app/picture.tsx',
  Generated = 'src/components/ui/example.tsx',
  GeneratedModule = 'src/components/ui/example.ts',
  Script = 'scripts/example.ts',
  Config = 'example.config.mjs',
  ScriptTest = 'scripts/__test__/example.test.ts',
}

enum RuleId {
  RestrictedSyntax = 'no-restricted-syntax',
  NoComments = 'conventions/no-comments',
  NoImgElement = '@next/next/no-img-element',
  RulesOfHooks = 'react-hooks/rules-of-hooks',
}

interface Finding {
  readonly ruleId: string | null;
  readonly severity: number;
}

interface SyntaxFinding extends Finding {
  readonly message: string;
}

type RuleSetting = number | ReadonlyArray<unknown>;

interface LintConfig {
  readonly rules: Readonly<Record<string, RuleSetting>>;
}

const ERROR_SEVERITY = 2;
const PLUGIN_RULE = /^(@next\/next|react-hooks)\//;

const severityOf = (setting: RuleSetting): unknown =>
  Array.isArray(setting) ? setting[0] : setting;
const eslint = new ESLint();

const messagesOf = async (code: string, filePath: ExampleFile) => {
  const [result] = await eslint.lintText(code, { filePath });
  return result?.messages ?? [];
};

const findingsOf = async (
  code: string,
  filePath: ExampleFile,
): Promise<ReadonlyArray<Finding>> =>
  (await messagesOf(code, filePath)).map(({ ruleId, severity }) => ({
    ruleId,
    severity,
  }));

const syntaxFindingsOf = async (
  code: string,
  filePath: ExampleFile,
): Promise<ReadonlyArray<SyntaxFinding>> =>
  (await messagesOf(code, filePath)).map(({ ruleId, severity, message }) => ({
    ruleId,
    severity,
    message,
  }));

const errorOf = (ruleId: RuleId): Finding => ({
  ruleId,
  severity: ERROR_SEVERITY,
});

describe('each selector of conventions section 3.2 is an error', () => {
  it.each([
    ['ForStatement', 'for (;;) {}\n', 'Use map, filter, reduce or Array.from.'],
    [
      'ForInStatement',
      'for (const key in record) {}\n',
      'Use Object.entries with map or reduce.',
    ],
    [
      'ForOfStatement',
      'for (const item of items) {}\n',
      'Use forEach, map, filter or reduce.',
    ],
    [
      'WhileStatement',
      'while (ready) {}\n',
      'Use recursion or a functional expression.',
    ],
    [
      'DoWhileStatement',
      'do {} while (ready);\n',
      'Use recursion or a functional expression.',
    ],
    ['splice', 'items.splice(0, 1);\n', 'Do not mutate arrays.'],
    ['sort', 'items.sort();\n', 'Use toSorted or toReversed.'],
    ['reverse', 'items.reverse();\n', 'Use toSorted or toReversed.'],
    [
      'let',
      'let count = 0;\nexport { count };\n',
      'Use const unless reassignment is genuinely required.',
    ],
    [
      'TSAnyKeyword',
      'export const value: any = 1;\n',
      'Use a named type or interface.',
    ],
  ])('%s', async (_selector, code, message) => {
    expect(await syntaxFindingsOf(code, ExampleFile.Script)).toEqual([
      { ruleId: RuleId.RestrictedSyntax, severity: ERROR_SEVERITY, message },
    ]);
  });

  it.each(Object.values(ExampleFile))('in %s as well', async (filePath) => {
    expect(
      await findingsOf('let count = 0;\nexport { count };\n', filePath),
    ).toEqual([errorOf(RuleId.RestrictedSyntax)]);
  });
});

describe('a comment is an error', () => {
  it.each([
    [ExampleFile.Script, 'export const one = 1; // why\n'],
    [ExampleFile.Config, '/* why */\nexport default 1;\n'],
    [
      ExampleFile.App,
      'export const Example = () => <main>{/* why */}</main>;\n',
    ],
  ])('in %s', async (filePath, code) => {
    expect(await findingsOf(code, filePath)).toEqual([
      errorOf(RuleId.NoComments),
    ]);
  });

  it('an eslint-disable comment is an error, and the rule it names still runs', async () => {
    const findings = await findingsOf(
      '// eslint-disable-next-line no-restricted-syntax\nlet count = 0;\nexport { count };\n',
      ExampleFile.Script,
    );
    expect(findings).toContainEqual(errorOf(RuleId.NoComments));
    expect(findings).toContainEqual(errorOf(RuleId.RestrictedSyntax));
  });

  it.each([
    [
      'a shortcut: marker',
      '// shortcut: one list for every page, index it above 1,000 entries\nexport const one = 1;\n',
    ],
    ['the #! line of a script', '#!/usr/bin/env node\nexport const one = 1;\n'],
  ])('%s passes', async (_name, code) => {
    expect(await findingsOf(code, ExampleFile.Script)).toEqual([]);
  });
});

describe('one file of src/ can hold an img element (index-home I-05)', () => {
  const IMAGE = 'export const Example = () => <img src="/a.png" alt="" />;\n';

  it('src/components/picture.tsx passes', async () => {
    expect(await findingsOf(IMAGE, ExampleFile.Picture)).toEqual([]);
  });

  it.each([
    ExampleFile.App,
    ExampleFile.Component,
    ExampleFile.OtherPicture,
    ExampleFile.Generated,
  ])('%s fails', async (filePath) => {
    expect(await findingsOf(IMAGE, filePath)).toEqual([
      errorOf(RuleId.NoImgElement),
    ]);
  });

  it('the other rules still hold in src/components/picture.tsx', async () => {
    expect(
      await findingsOf(
        'export const Example = () => <div style={{ color: 1 }} />;\n',
        ExampleFile.Picture,
      ),
    ).toEqual([errorOf(RuleId.RestrictedSyntax)]);
  });
});

describe('an enum', () => {
  it('is an error in a script that Node runs', async () => {
    expect(
      await findingsOf("export enum Kind { A = 'a' }\n", ExampleFile.Script),
    ).toEqual([errorOf(RuleId.RestrictedSyntax)]);
  });

  it.each([ExampleFile.App, ExampleFile.ScriptTest])(
    'passes in %s, which a bundler compiles',
    async (filePath) => {
      expect(
        await findingsOf("export enum Kind { A = 'a' }\n", filePath),
      ).toEqual([]);
    },
  );
});

describe('the Next.js and React hooks rules are errors', () => {
  it('every rule of the two plugins, in a file of the app', async () => {
    const config = (await eslint.calculateConfigForFile(
      ExampleFile.App,
    )) as LintConfig;
    const pluginRules = Object.entries(config.rules).filter(([rule]) =>
      PLUGIN_RULE.test(rule),
    );
    expect(pluginRules.length).toBeGreaterThan(0);
    expect(
      pluginRules.filter(
        ([, setting]) => severityOf(setting) !== ERROR_SEVERITY,
      ),
    ).toEqual([]);
  });

  it('an <img> element', async () => {
    expect(
      await findingsOf(
        'export const Example = () => <img src="/a.png" alt="" />;\n',
        ExampleFile.App,
      ),
    ).toEqual([errorOf(RuleId.NoImgElement)]);
  });

  it('a hook in a condition', async () => {
    expect(
      await findingsOf(
        "import { useState } from 'react';\nexport const Example = ({ open }) => {\n  if (open) useState(0);\n  return null;\n};\n",
        ExampleFile.App,
      ),
    ).toContainEqual(errorOf(RuleId.RulesOfHooks));
  });

  it('a page as written here passes', async () => {
    expect(
      await findingsOf(
        'import Link from \'next/link\';\nconst Page = () => <Link href="/">Home</Link>;\nexport default Page;\n',
        ExampleFile.App,
      ),
    ).toEqual([]);
  });
});

describe('a class with an arbitrary value, and an inline style, are errors in src/ (R-14)', () => {
  const tokenMessage = (message: string): boolean =>
    message.includes('src/app/globals.css') &&
    message.includes('jl-frontend-design');

  it.each([
    [
      'max-w-[1200px]',
      ExampleFile.App,
      'export const Example = () => <div className="max-w-[1200px] p-4" />;\n',
    ],
    [
      'bg-(--x)',
      ExampleFile.App,
      'export const Example = () => <div className="bg-(--x)" />;\n',
    ],
    [
      '[color:red]',
      ExampleFile.App,
      'export const Example = () => <div className="p-2 [color:red]" />;\n',
    ],
    [
      'an arbitrary value in a template part',
      ExampleFile.App,
      'export const Example = ({ size }) => <div className={`p-2 ${size} top-[3px]`} />;\n',
    ],
    [
      'an arbitrary value in a constant of a .ts module',
      ExampleFile.AppModule,
      "export const CLASSES = 'mt-[13px]';\n",
    ],
    [
      'an arbitrary property after a variant, md:[color:red]',
      ExampleFile.App,
      'export const Example = () => <div className="p-2 md:[color:red]" />;\n',
    ],
    [
      'an arbitrary container query, @[30rem]:flex',
      ExampleFile.App,
      'export const Example = () => <div className="@[30rem]:flex" />;\n',
    ],
    [
      'a style attribute',
      ExampleFile.App,
      'export const Example = () => <div style={{ color: 1 }} />;\n',
    ],
  ])('%s', async (_name, filePath, code) => {
    const findings = await syntaxFindingsOf(code, filePath);
    expect(findings).toHaveLength(1);
    expect(findings[0]).toMatchObject({
      ruleId: RuleId.RestrictedSyntax,
      severity: ERROR_SEVERITY,
    });
    expect(tokenMessage(findings[0]?.message ?? '')).toBe(true);
  });

  it('a class made of tokens passes: max-w-page, the gutter, the press scale', async () => {
    expect(
      await findingsOf(
        'export const Example = () => <div className="max-w-page px-6 md:px-12 motion-safe:active:scale-97 type-display" />;\n',
        ExampleFile.App,
      ),
    ).toEqual([]);
  });

  it('the loop rules still hold in src/', async () => {
    expect(await findingsOf('for (;;) {}\n', ExampleFile.AppModule)).toEqual([
      errorOf(RuleId.RestrictedSyntax),
    ]);
  });

  it('a script outside src/ may hold a bracket in a string', async () => {
    expect(
      await findingsOf(
        "export const SELECTOR = '[data-x]';\n",
        ExampleFile.Script,
      ),
    ).toEqual([]);
  });
});

describe('the rules against an arbitrary value and an inline style skip one folder, src/components/ui/ (look-foundation I-02)', () => {
  const ARBITRARY =
    'export const Example = () => <div className="max-w-[1px]" />;\n';
  const STYLE = 'export const Example = () => <div style={{ color: 1 }} />;\n';

  it.each([
    ['max-w-[1px]', ARBITRARY],
    ['a style attribute', STYLE],
  ])('%s fails in a component of ours', async (_name, code) => {
    expect(await findingsOf(code, ExampleFile.Component)).toEqual([
      errorOf(RuleId.RestrictedSyntax),
    ]);
  });

  it.each([
    ['max-w-[1px]', ARBITRARY, ExampleFile.Generated],
    ['a style attribute', STYLE, ExampleFile.Generated],
    [
      'an arbitrary value in a .ts module',
      "export const CLASSES = 'ring-[3px]';\n",
      ExampleFile.GeneratedModule,
    ],
  ])(
    '%s passes in a file that the shadcn CLI writes',
    async (_name, code, filePath) => {
      expect(await findingsOf(code, filePath)).toEqual([]);
    },
  );

  it.each([
    ['a loop', 'for (;;) {}\n'],
    ['a comment', 'export const one = 1; // why\n'],
  ])('%s is still an error there', async (_name, code) => {
    expect(await findingsOf(code, ExampleFile.Generated)).toHaveLength(1);
  });
});
