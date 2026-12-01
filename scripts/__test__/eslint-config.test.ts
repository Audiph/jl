import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

enum ExampleFile {
  App = 'src/app/example.tsx',
  Script = 'scripts/example.ts',
  Config = 'example.config.mjs',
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

const ERROR_SEVERITY = 2;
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

describe('the Next.js and React hooks rules are errors', () => {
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
