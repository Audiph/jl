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

const TOKEN_TABLE =
  'the tokens of @theme in src/app/globals.css, from the token tables of jl-frontend-design';
const ARBITRARY_CLASS = '/(-\\[|-\\(|(^|[\\s:@])\\[)/';

const ARBITRARY_VALUE_MESSAGE = `A class with an arbitrary value bypasses the tokens. Use ${TOKEN_TABLE}.`;

const TOKEN_ONLY_SYNTAX = [
  {
    selector: `Literal[value=${ARBITRARY_CLASS}]`,
    message: ARBITRARY_VALUE_MESSAGE,
  },
  {
    selector: `TemplateElement[value.raw=${ARBITRARY_CLASS}]`,
    message: ARBITRARY_VALUE_MESSAGE,
  },
  {
    selector: "JSXAttribute[name.name='style']",
    message: `No inline style. Use a class from ${TOKEN_TABLE}.`,
  },
];

const GSAP_IMPORT_MESSAGE =
  "GSAP loads after hydration: import it with import() in src/motion/load.ts, and write its types as typeof import('gsap').";

const LATE_LOADED_IMPORTS = {
  paths: [{ name: 'gsap', message: GSAP_IMPORT_MESSAGE }],
  patterns: [{ group: ['gsap/*'], message: GSAP_IMPORT_MESSAGE }],
};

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

const OFF = 'off';
const ERROR = 'error';
const NODE_SCRIPTS = ['scripts/*.ts'];

const severityOf = (setting) => (Array.isArray(setting) ? setting[0] : setting);

const asError = (setting) => {
  const severity = severityOf(setting);
  if (severity === OFF || severity === 0) return setting;
  if (Array.isArray(setting)) return [ERROR, ...setting.slice(1)];
  return ERROR;
};

const asErrors = (config) => ({
  ...config,
  files: APP_FILES,
  rules: Object.fromEntries(
    Object.entries(config.rules).map(([rule, setting]) => [
      rule,
      asError(setting),
    ]),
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
  {
    files: APP_FILES,
    rules: {
      'no-restricted-syntax': [
        ERROR,
        ...RESTRICTED_SYNTAX,
        ...TOKEN_ONLY_SYNTAX,
      ],
      'no-restricted-imports': [ERROR, LATE_LOADED_IMPORTS],
    },
  },
  {
    files: NODE_SCRIPTS,
    rules: {
      'no-restricted-syntax': [
        ERROR,
        ...RESTRICTED_SYNTAX,
        {
          selector: 'TSEnumDeclaration',
          message:
            'Node runs this file by type stripping: use a const object and a type of the same name.',
        },
      ],
    },
  },
];
