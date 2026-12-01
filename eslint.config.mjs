import babelParser from '@babel/eslint-parser';
import nextPlugin from '@next/eslint-plugin-next';
import reactHooks from 'eslint-plugin-react-hooks';

const SHORTCUT_MARKER = /^\s*shortcut:/;
const HASHBANG_TYPES = ['Shebang', 'Hashbang'];
const CODE_FILES = ['**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}'];
const JSX_FILES = ['**/*.{tsx,jsx}'];
const APP_FILES = ['src/**/*.{ts,tsx}'];

const RESTRICTED_SYNTAX = [
  {
    selector: 'ForStatement',
    message: 'Use map, filter, reduce or Array.from.',
  },
  {
    selector: 'ForInStatement',
    message: 'Use Object.entries with map or reduce.',
  },
  {
    selector: 'ForOfStatement',
    message: 'Use forEach, map, filter or reduce.',
  },
  {
    selector: 'WhileStatement',
    message: 'Use recursion or a functional expression.',
  },
  {
    selector: 'DoWhileStatement',
    message: 'Use recursion or a functional expression.',
  },
  {
    selector: "CallExpression[callee.property.name='splice']",
    message: 'Do not mutate arrays.',
  },
  {
    selector: 'CallExpression[callee.property.name=/^(sort|reverse)$/]',
    message: 'Use toSorted or toReversed.',
  },
  {
    selector: 'VariableDeclaration[kind="let"]',
    message: 'Use const unless reassignment is genuinely required.',
  },
  { selector: 'TSAnyKeyword', message: 'Use a named type or interface.' },
];

const noComments = {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      comment:
        'No comments in code. Only a "shortcut:" marker with its limit and its trigger is allowed.',
    },
  },
  create: (context) => ({
    Program: () =>
      context.sourceCode
        .getAllComments()
        .filter(
          (comment) =>
            !HASHBANG_TYPES.includes(comment.type) &&
            !SHORTCUT_MARKER.test(comment.value),
        )
        .forEach((comment) =>
          context.report({ loc: comment.loc, messageId: 'comment' }),
        ),
  }),
};

const babelOptionsWith = (plugins) => ({
  parser: babelParser,
  parserOptions: {
    requireConfigFile: false,
    babelOptions: {
      babelrc: false,
      configFile: false,
      parserOpts: { plugins },
    },
  },
});

const asErrors = (config) => ({
  ...config,
  files: APP_FILES,
  rules: Object.fromEntries(
    Object.keys(config.rules).map((rule) => [rule, 'error']),
  ),
});

export default [
  { ignores: ['.next/', 'out/', 'coverage/', 'next-env.d.ts'] },
  {
    files: CODE_FILES,
    languageOptions: babelOptionsWith(['typescript']),
    linterOptions: {
      noInlineConfig: true,
      reportUnusedDisableDirectives: 'error',
    },
    plugins: { conventions: { rules: { 'no-comments': noComments } } },
    rules: {
      'conventions/no-comments': 'error',
      'no-restricted-syntax': ['error', ...RESTRICTED_SYNTAX],
    },
  },
  {
    files: JSX_FILES,
    languageOptions: babelOptionsWith(['typescript', 'jsx']),
  },
  asErrors(nextPlugin.configs.recommended),
  asErrors(reactHooks.configs.flat.recommended),
];
