import { readFileSync, writeFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import { describe, expect, it } from 'vitest';
import nextConfig, { pageExtensionsFor } from '../../next.config.ts';
import { PINNED_ACTION_VERSION } from '../check-comments.ts';
import { FLAG_SETTING } from '../make-meta-images.ts';
import { RESUME_STAMP } from '../resume-pdf.ts';
import { parseBuildMonth } from '../../src/content/build-month.ts';
import {
  CONTINUE_BRAND_LABEL,
  RAVEL_MEASURES,
} from '../../src/content/measures.ts';
import { ProfileUrl } from '../../src/content/profile.ts';
import { STUDIES, StudyUrl } from '../../src/content/studies.ts';
import { SITE_URL } from '../../src/site.ts';
import {
  filesIn,
  folderWith,
  NOT_FOUND,
  shaOf,
  temporaryFolder,
} from './helpers/files.ts';
import { readManifest } from './helpers/manifest.ts';
import {
  Directive,
  directiveMismatch,
  forbiddenSource,
  PolicySource,
  policyProblems,
  REQUIRED_DIRECTIVES,
  SCRIPT_LOADING_DIRECTIVES,
  WILDCARD,
} from './helpers/policy.ts';
import { blockLines, workflowProblems } from './helpers/workflow.ts';

interface CompilerOptions {
  readonly strict: boolean;
  readonly noImplicitReturns: boolean;
  readonly noUnusedLocals: boolean;
  readonly noUnusedParameters: boolean;
  readonly moduleResolution: string;
}

interface TsConfig {
  readonly compilerOptions: CompilerOptions;
}

interface ResponseHeader {
  readonly key: string;
  readonly value: string;
}

interface HeaderRule {
  readonly source: string;
  readonly headers: ReadonlyArray<ResponseHeader>;
}

interface VercelConfig {
  readonly $schema: string;
  readonly headers: ReadonlyArray<HeaderRule>;
}

enum RouteSource {
  EveryPath = '/(.*)',
  HashedFiles = '/_next/static/(.*)',
}

enum HeaderName {
  ContentSecurityPolicy = 'Content-Security-Policy',
  ContentTypeOptions = 'X-Content-Type-Options',
  ReferrerPolicy = 'Referrer-Policy',
  PermissionsPolicy = 'Permissions-Policy',
  CacheControl = 'Cache-Control',
}

enum TailwindPackage {
  Core = 'tailwindcss',
  PostcssPlugin = '@tailwindcss/postcss',
  Postcss = 'postcss',
}

enum NextPackage {
  Core = 'next',
  EslintPlugin = '@next/eslint-plugin-next',
}

const FULL_VERSION = /^(\d+)\.\d+\.\d+$/;
const EXACT_VERSION = /^\d+\.\d+\.\d+$/;
const TAILWIND_VERSION = '4.3.5';
const NEXT_VERSION = '16.5.2';
const USES_LINE = /^\s*(-\s+)?uses:/;
const KEY_OF_A_BLOCK = /^ {2}\S/;

const nvmrc = readFileSync('.nvmrc', 'utf8');
const manifest = readManifest();
const tsconfig = JSON.parse(readFileSync('tsconfig.json', 'utf8')) as TsConfig;
const ci = readFileSync('.github/workflows/ci.yml', 'utf8');

const NEXT_STEP = '\n      - name:';

const stepAfterBuild = (marker: string): string => {
  const build = ci.indexOf('run: npm run build');
  const check = ci.indexOf(marker);
  expect(build).toBeGreaterThan(NOT_FOUND);
  expect(check).toBeGreaterThan(build);
  return ci.slice(check, ci.indexOf(NEXT_STEP, check));
};
const vercel = JSON.parse(readFileSync('vercel.json', 'utf8')) as VercelConfig;

const VERCEL_SCHEMA = 'https://openapi.vercel.sh/vercel.json';
const CANONICAL_HOST = new URL(SITE_URL).hostname.replace(/^www\./, '');
const SITE_MODULE = join('src', 'site.ts');
const CONTENT_FOLDER = 'content';
const US_ENGLISH = 'en-US';
const CODE_FILE = /\.tsx?$/;
const URL_TEXT = /https?:\/\/\S+/g;
const PHONE_NUMBER = /\+?\d(?:[ ()-]*\d){6,}/;

const ONE_HOME_VALUES: ReadonlyArray<string> = [
  CONTINUE_BRAND_LABEL,
  String(RAVEL_MEASURES.tests),
  RAVEL_MEASURES.tests.toLocaleString(US_ENGLISH),
  String(RAVEL_MEASURES.lineCoveragePercent),
  ...Object.values(ProfileUrl),
  ...Object.values(StudyUrl),
];

const headersOf = (
  config: VercelConfig,
  source: RouteSource,
): Readonly<Record<string, string>> =>
  Object.fromEntries(
    config.headers
      .filter((rule) => rule.source === source)
      .flatMap((rule) => rule.headers)
      .map((header) => [header.key, header.value]),
  );

const rulesWithARepeatedHeader = (
  config: VercelConfig,
): ReadonlyArray<string> =>
  config.headers
    .filter((rule) => {
      const keys = rule.headers.map((header) => header.key.toLowerCase());
      return new Set(keys).size !== keys.length;
    })
    .map((rule) => rule.source);

const policy =
  headersOf(vercel, RouteSource.EveryPath)[HeaderName.ContentSecurityPolicy] ??
  '';

const SCRIPT_SRC_OF_HEADER = "script-src 'self' 'unsafe-inline'";

const policyWithScriptSource = (source: string): string =>
  policy.replace(
    `${SCRIPT_SRC_OF_HEADER};`,
    `${SCRIPT_SRC_OF_HEADER} ${source};`,
  );

const filesHolding = (folder: string, text: string): ReadonlyArray<string> =>
  filesIn(folder)
    .filter((path) => readFileSync(path, 'utf8').includes(text))
    .toSorted();

const copiesOutsideContent = (
  folder: string,
  values: ReadonlyArray<string>,
): ReadonlyArray<string> => {
  const home = `${join(folder, CONTENT_FOLDER)}${sep}`;
  return filesIn(folder)
    .filter((path) => !path.startsWith(home))
    .filter((path) => {
      const text = readFileSync(path, 'utf8');
      return values.some((value) => text.includes(value));
    });
};

const filesWithAPhoneNumber = (folder: string): ReadonlyArray<string> =>
  filesIn(folder)
    .filter((path) => CODE_FILE.test(path))
    .filter((path) =>
      PHONE_NUMBER.test(readFileSync(path, 'utf8').replaceAll(URL_TEXT, '')),
    );

const keysOfBlock = (yaml: string, key: string): ReadonlyArray<string> => {
  const lines = yaml.split('\n');
  const start = lines.indexOf(`${key}:`);
  return start === NOT_FOUND
    ? []
    : blockLines(lines, start)
        .filter((line) => KEY_OF_A_BLOCK.test(line))
        .map((line) => line.trim());
};

const withAJobLine = (text: string, line: string): string =>
  text.replace(/^( {4})runs-on:/m, `$1${line}\n$1runs-on:`);

describe('the Node version has one major (R-05, I-01)', () => {
  it('.nvmrc holds one full version and nothing else', () => {
    expect(nvmrc).toMatch(/^\d+\.\d+\.\d+\n$/);
  });

  it('engines.node names the major of .nvmrc, and npm refuses another', () => {
    const major = FULL_VERSION.exec(nvmrc.trim())?.[1];
    expect(manifest.engines.node).toBe(`${major}.x`);
    expect(readFileSync('.npmrc', 'utf8').split('\n')).toContain(
      'engine-strict=true',
    );
  });

  it('CI installs the Node of .nvmrc', () => {
    expect(ci).toContain('node-version-file: .nvmrc');
  });
});

describe('Tailwind CSS builds through its PostCSS plugin (R-01 of tokens)', () => {
  it('pins tailwindcss and @tailwindcss/postcss at 4.3.5, and postcss at an exact version', () => {
    expect(manifest.devDependencies[TailwindPackage.Core]).toBe(
      TAILWIND_VERSION,
    );
    expect(manifest.devDependencies[TailwindPackage.PostcssPlugin]).toBe(
      TAILWIND_VERSION,
    );
    expect(manifest.devDependencies[TailwindPackage.Postcss]).toMatch(
      EXACT_VERSION,
    );
  });

  it.each([['^4.3.5'], ['~8.5.34'], ['8.x'], ['latest']])(
    'a range such as %s is not an exact version',
    (range) => {
      expect(range).not.toMatch(EXACT_VERSION);
    },
  );

  it('names the PostCSS plugin of Tailwind in postcss.config.mjs', async () => {
    const { default: postcssConfig } = await import('../../postcss.config.mjs');
    expect(postcssConfig).toEqual({
      plugins: { [TailwindPackage.PostcssPlugin]: {} },
    });
  });
});

describe('the compiler (R-08)', () => {
  it('is strict, refuses unused names and implicit returns, and resolves as a bundler does', () => {
    expect(tsconfig.compilerOptions).toMatchObject({
      strict: true,
      noImplicitReturns: true,
      noUnusedLocals: true,
      noUnusedParameters: true,
      moduleResolution: 'bundler',
    });
  });
});

describe('Next.js and its lint plugin (Next 13)', () => {
  it(`pins next and @next/eslint-plugin-next at ${NEXT_VERSION}, one exact version`, () => {
    expect(manifest.dependencies[NextPackage.Core]).toBe(NEXT_VERSION);
    expect(manifest.devDependencies[NextPackage.EslintPlugin]).toBe(
      NEXT_VERSION,
    );
  });

  it('next dev writes no AGENTS.md: the agent rules and the upgrade reminders are off', () => {
    expect(nextConfig.agentRules).toBe(false);
    expect(nextConfig.experimental?.agentUpgrade).toBe(false);
  });
});

describe('the site needs no server (I-03)', () => {
  it('next build writes a static export', () => {
    expect(nextConfig.output).toBe('export');
  });
});

describe('the capture pages are in a build with JL_META_IMAGES=1 only (launch-meta R-09)', () => {
  it('the usual build reads tsx and ts pages, so a page.meta.tsx is not a route', () => {
    expect(nextConfig.pageExtensions).toEqual(['tsx', 'ts']);
    expect(pageExtensionsFor(undefined)).toEqual(['tsx', 'ts']);
  });

  it('npm run meta:images builds with the flag that next.config.ts reads, then runs the script', () => {
    expect(manifest.scripts['meta:images']).toBe(
      `${FLAG_SETTING} next build && node scripts/make-meta-images.ts`,
    );
    expect(FLAG_SETTING).toBe('JL_META_IMAGES=1');
  });

  it('JL_META_IMAGES=1 adds meta.tsx, and no other value does', () => {
    expect(pageExtensionsFor('1')).toEqual(['tsx', 'ts', 'meta.tsx']);
    expect(pageExtensionsFor('0')).toEqual(['tsx', 'ts']);
    expect(pageExtensionsFor('true')).toEqual(['tsx', 'ts']);
  });
});

describe('the images of a static export (work R-05)', () => {
  it('are not optimised by a server: next build of an export refuses the image optimiser', () => {
    expect(nextConfig.images?.unoptimized).toBe(true);
  });

  it('sharp, which only the capture script and its tests use, is a devDependency at an exact version', () => {
    expect(manifest.devDependencies.sharp).toBe('0.35.6');
  });
});

describe('the build month of next build (R-09)', () => {
  it('gives BUILD_MONTH in the form YYYY-MM, which the reader of src/content accepts', () => {
    const value = nextConfig.env?.BUILD_MONTH;
    expect(value).toMatch(/^\d{4}-\d{2}$/);
    expect(() => parseBuildMonth(value)).not.toThrow();
  });
});

describe('the workflow CI cannot write and reads no secret (I-04)', () => {
  it('runs on pull_request only', () => {
    expect(keysOfBlock(ci, 'on')).toEqual(['pull_request:']);
  });

  it('has one permissions block, contents: read, and reads no secret', () => {
    expect(workflowProblems(ci, [])).toEqual([]);
  });

  it.each([
    [
      'contents: write',
      (text: string) => text.replace('  contents: read', '  contents: write'),
    ],
    [
      'a second scope',
      (text: string) =>
        text.replace('  contents: read', '  contents: read\n  issues: write'),
    ],
    [
      'permissions: read-all',
      (text: string) =>
        text.replace(
          /^permissions:\n {2}contents: read/m,
          'permissions: read-all',
        ),
    ],
    [
      'no permissions block',
      (text: string) =>
        text.replace(/^permissions:\n {2}contents: read\n/m, ''),
    ],
    [
      'a permissions block in the job',
      (text: string) => withAJobLine(text, 'permissions: write-all'),
    ],
    [
      'toJSON(secrets)',
      (text: string) => withAJobLine(text, 'env: ${{ toJSON(secrets) }}'),
    ],
    [
      'a named secret',
      (text: string) => withAJobLine(text, 'env: ${{ secrets.VERCEL_TOKEN }}'),
    ],
    [
      "secrets['…']",
      (text: string) =>
        withAJobLine(text, "env: ${{ secrets['VERCEL_TOKEN'] }}"),
    ],
    [
      'SECRETS in upper case',
      (text: string) => withAJobLine(text, 'env: ${{ SECRETS.VERCEL_TOKEN }}'),
    ],
  ])('a copy with %s fails the check', (_name, change) => {
    const changed = change(ci);
    expect(changed, 'the change did not apply').not.toBe(ci);
    expect(workflowProblems(changed, [])).not.toEqual([]);
  });

  it('lets through the one secret a workflow may read, and not a longer name that starts with it', () => {
    const allowed = 'secrets.VERCEL_TOKEN';
    expect(
      workflowProblems(withAJobLine(ci, `env: \${{ ${allowed} }}`), [allowed]),
    ).toEqual([]);
    expect(
      workflowProblems(withAJobLine(ci, `env: \${{ ${allowed}_2 }}`), [
        allowed,
      ]),
    ).not.toEqual([]);
  });

  it.each([
    [
      'pull_request_target',
      (text: string) =>
        text.replace('  pull_request:', '  pull_request_target:'),
    ],
    [
      'a second trigger',
      (text: string) =>
        text.replace('  pull_request:', '  pull_request:\n  push:'),
    ],
  ])('a copy with %s fails the trigger check', (_name, change) => {
    const changed = change(ci);
    expect(changed, 'the change did not apply').not.toBe(ci);
    expect(keysOfBlock(changed, 'on')).not.toEqual(['pull_request:']);
  });

  it('checks out without keeping the token', () => {
    expect(ci).toContain('persist-credentials: false');
  });

  it.each([
    ['a tag', 'uses: actions/checkout@v7 # v7.0.1'],
    ['a SHA with no version', `uses: actions/checkout@${shaOf('a')}`],
  ])('a pin by %s fails', (_name, line) => {
    expect(PINNED_ACTION_VERSION.test(`      - ${line}`)).toBe(false);
  });

  it('pins each action to a SHA, with its version after it', () => {
    const uses = ci.split('\n').filter((line) => USES_LINE.test(line));
    expect(uses.length).toBeGreaterThan(0);
    expect(uses.filter((line) => !PINNED_ACTION_VERSION.test(line))).toEqual(
      [],
    );
  });

  it('has the job checks, which the branch rule on main names', () => {
    expect(keysOfBlock(ci, 'jobs')).toEqual(['checks:']);
  });

  it('checks after the build that out/work holds one page for each study of STUDIES, and no other (studies I-01)', () => {
    const block = stepAfterBuild('(I-01 of studies)');
    expect(
      Array.from(
        block.matchAll(/out\/work\/([\w-]+)\.html/g),
        ([, slug]) => slug,
      ),
    ).toEqual(STUDIES.map((study) => study.slug));
    expect(block).toContain("find out/work -name '*.html' | sort");
  });

  it('checks the metadata of the pages after the build (launch-meta I-01, I-02)', () => {
    const build = ci.indexOf('run: npm run build');
    const check = ci.indexOf('run: node scripts/check-metadata.ts');
    expect(build).toBeGreaterThan(NOT_FOUND);
    expect(check).toBeGreaterThan(build);
  });

  it.each([
    [
      'no hover colour of the built look (look-home R-13)',
      '(R-13 of look-home)',
      "grep -ohF -- '--color-primary-hover'",
    ],
    [
      'no class of the built type scale (look-pages R-11)',
      '(R-11 of look-pages)',
      'text-(display|title|heading|body-lg|body|label|icon)|font-headline|max-w-prose',
    ],
    [
      'the dark values in a block for a screen only (index-foundation R-01, R-03)',
      '(R-01 and R-03 of index-foundation)',
      '@media screen and \\(prefers-color-scheme: ?dark\\) ?\\{:root\\{--color-background:',
    ],
  ])(
    'checks after the build that the CSS of the export holds %s, and fails with no CSS file or a grep error',
    (_name, marker, pattern) => {
      const step = stepAfterBuild(marker);
      expect(step).toContain(pattern);
      expect(step).toContain('the export holds no CSS file');
      expect(step).toContain('if [ "$status" -gt 1 ]; then');
      expect(step).not.toContain('|| true');
    },
  );

  it('measures the script budget after the build (motion-foundation R-01, R-02)', () => {
    const build = ci.indexOf('run: npm run build');
    const budget = ci.indexOf('run: node scripts/check-script-budget.ts');
    expect(build).toBeGreaterThan(NOT_FOUND);
    expect(budget).toBeGreaterThan(build);
  });
});

describe('the headers of vercel.json (R-01, R-02)', () => {
  it('names the schema of vercel.json', () => {
    expect(vercel.$schema).toBe(VERCEL_SCHEMA);
  });

  it('has one rule for every path and one for the hashed files, and no other', () => {
    expect(vercel.headers.map((rule) => rule.source)).toEqual([
      RouteSource.EveryPath,
      RouteSource.HashedFiles,
    ]);
  });

  it('gives every path the four headers of the spec, with their values (R-01)', () => {
    expect(headersOf(vercel, RouteSource.EveryPath)).toEqual({
      [HeaderName.ContentSecurityPolicy]:
        "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests",
      [HeaderName.ContentTypeOptions]: 'nosniff',
      [HeaderName.ReferrerPolicy]: 'strict-origin-when-cross-origin',
      [HeaderName.PermissionsPolicy]:
        'camera=(), microphone=(), geolocation=()',
    });
  });

  it('names each header once in each rule, whatever its case', () => {
    expect(rulesWithARepeatedHeader(vercel)).toEqual([]);
  });

  it('finds a rule that names a header twice', () => {
    const [everyPath, ...rest] = vercel.headers;
    const repeated: HeaderRule = {
      source: RouteSource.EveryPath,
      headers: [
        ...(everyPath?.headers ?? []),
        {
          key: HeaderName.ContentSecurityPolicy.toLowerCase(),
          value: PolicySource.Self,
        },
      ],
    };
    expect(
      rulesWithARepeatedHeader({ ...vercel, headers: [repeated, ...rest] }),
    ).toEqual([RouteSource.EveryPath]);
  });

  it('caches the hashed files for a year, as immutable (R-02)', () => {
    expect(headersOf(vercel, RouteSource.HashedFiles)).toEqual({
      [HeaderName.CacheControl]: 'public, max-age=31536000, immutable',
    });
  });
});

describe('the policy of vercel.json (I-01)', () => {
  it('keeps its four directives and allows no eval and no wildcard', () => {
    expect(policyProblems(policy)).toEqual([]);
  });

  it.each(REQUIRED_DIRECTIVES)(
    'a copy with no $directive fails the check',
    ({ directive, source }) => {
      const changed = policy.replace(`${directive} ${source};`, '');
      expect(changed, 'the change did not apply').not.toBe(policy);
      expect(policyProblems(changed)).toEqual([
        directiveMismatch(directive, source, []),
      ]);
    },
  );

  it.each([
    [
      'default-src that allows another origin',
      Directive.DefaultSrc,
      PolicySource.Self,
      `${PolicySource.Self} https://cdn.example.com`,
    ],
    [
      'object-src that allows self',
      Directive.ObjectSrc,
      PolicySource.None,
      PolicySource.Self,
    ],
    [
      'base-uri that allows none',
      Directive.BaseUri,
      PolicySource.Self,
      PolicySource.None,
    ],
    [
      'frame-ancestors that allows self',
      Directive.FrameAncestors,
      PolicySource.None,
      PolicySource.Self,
    ],
  ])(
    'a copy with %s fails the check',
    (_name, directive, source, changedSources) => {
      const changed = policy.replace(
        `${directive} ${source};`,
        `${directive} ${changedSources};`,
      );
      expect(changed, 'the change did not apply').not.toBe(policy);
      expect(policyProblems(changed)).toEqual([
        directiveMismatch(directive, source, [changedSources]),
      ]);
    },
  );

  it('a copy that names object-src twice fails the check', () => {
    const repeated = `${Directive.ObjectSrc} ${PolicySource.None}`;
    expect(policyProblems(`${repeated}; ${policy}`)).toEqual([
      directiveMismatch(Directive.ObjectSrc, PolicySource.None, [
        PolicySource.None,
        PolicySource.None,
      ]),
    ]);
  });

  it.each([
    ['unsafe-eval', PolicySource.UnsafeEval],
    ['a * source', WILDCARD],
    ['a wildcard host', `https://${WILDCARD}.example.com`],
    ['UNSAFE-EVAL in upper case', PolicySource.UnsafeEval.toUpperCase()],
  ])('a copy whose script-src allows %s fails the check', (_name, extra) => {
    const scriptSources = `${Directive.ScriptSrc} ${PolicySource.Self} ${PolicySource.UnsafeInline}`;
    const changed = policy.replace(
      scriptSources,
      `${Directive.ScriptSrc} ${PolicySource.Self} ${extra} ${PolicySource.UnsafeInline}`,
    );
    expect(changed, 'the change did not apply').not.toBe(policy);
    expect(policyProblems(changed)).toEqual([
      forbiddenSource(Directive.ScriptSrc, extra.toLowerCase()),
    ]);
  });

  it('the header as it is gives no problem, with its data: in img-src', () => {
    expect(policy).toContain("img-src 'self' data:;");
    expect(policyProblems(policy)).toEqual([]);
  });

  it('a copy whose script-src allows a host gives no problem, because a host is not a scheme source', () => {
    const changed = policyWithScriptSource('https://example.com');
    expect(changed, 'the change did not apply').not.toBe(policy);
    expect(policyProblems(changed)).toEqual([]);
  });

  it('holds the five directives that load a script, and no other', () => {
    expect(SCRIPT_LOADING_DIRECTIVES.toSorted()).toEqual([
      'child-src',
      'script-src',
      'script-src-attr',
      'script-src-elem',
      'worker-src',
    ]);
  });

  it.each(['https:', 'http:', 'data:', 'blob:'])(
    'a copy whose script-src allows the scheme source %s fails the check',
    (scheme) => {
      const changed = policyWithScriptSource(scheme);
      expect(changed, 'the change did not apply').not.toBe(policy);
      expect(policyProblems(changed)).toEqual([
        forbiddenSource('script-src', scheme),
      ]);
    },
  );

  it('a copy whose script-src allows HTTPS: in upper case fails the check', () => {
    const changed = policyWithScriptSource('HTTPS:');
    expect(changed, 'the change did not apply').not.toBe(policy);
    expect(policyProblems(changed)).toEqual([
      forbiddenSource('script-src', 'https:'),
    ]);
  });

  it.each(['script-src-elem', 'script-src-attr', 'worker-src', 'child-src'])(
    'a copy with %s https: added at the end fails the check',
    (directive) => {
      expect(policyProblems(`${policy}; ${directive} https:`)).toEqual([
        forbiddenSource(directive, 'https:'),
      ]);
    },
  );

  it('a copy whose default-src allows https: gives one problem, from default-src held to self alone', () => {
    const changed = policy.replace(
      "default-src 'self';",
      "default-src 'self' https:;",
    );
    expect(changed, 'the change did not apply').not.toBe(policy);
    expect(policyProblems(changed)).toEqual([
      directiveMismatch(Directive.DefaultSrc, PolicySource.Self, [
        "'self' https:",
      ]),
    ]);
  });
});

describe('one canonical address (I-02)', () => {
  it('only src/site.ts holds it in src/, apart from the stamp that make-resume-pdf writes from the page (resume I-01)', () => {
    expect(
      filesHolding('src', CANONICAL_HOST).filter(
        (path) => path !== RESUME_STAMP,
      ),
    ).toEqual([SITE_MODULE]);
  });

  it('finds a second file that holds it', () => {
    const folder = temporaryFolder('jl-canonical-');
    writeFileSync(join(folder, 'site.ts'), `https://www.${CANONICAL_HOST}`);
    writeFileSync(join(folder, 'page.tsx'), `https://${CANONICAL_HOST}/`);
    writeFileSync(join(folder, 'other.ts'), 'https://example.com');
    expect(filesHolding(folder, CANONICAL_HOST)).toEqual([
      join(folder, 'page.tsx'),
      join(folder, 'site.ts'),
    ]);
  });
});

describe('one home for the numbers and the URLs of the content (content I-02)', () => {
  it('names the eight values of the spec: the Continue store is the eighth (studies I-07)', () => {
    expect(ONE_HOME_VALUES).toEqual([
      '40+',
      '3411',
      '3,411',
      '99.14',
      'https://github.com/Audiph',
      'https://www.linkedin.com/in/marc-joseph-lagarde-198652172/',
      'https://resurgence.thrudark.com/',
      'https://it.maryslandfarm.com/',
    ]);
  });

  it('only src/content holds them in src/', () => {
    expect(copiesOutsideContent('src', ONE_HOME_VALUES)).toEqual([]);
  });

  it('finds 40+ in a page.tsx, and lets the same values through in src/content', () => {
    const folder = folderWith('jl-one-home-', {
      [join('app', 'page.tsx')]: `<p>${CONTINUE_BRAND_LABEL} brands</p>`,
      [join(CONTENT_FOLDER, 'measures.ts')]: ONE_HOME_VALUES.join('\n'),
      [join(CONTENT_FOLDER, '__test__', 'measures.test.ts')]:
        ONE_HOME_VALUES.join('\n'),
    });
    expect(copiesOutsideContent(folder, ONE_HOME_VALUES)).toEqual([
      join(folder, 'app', 'page.tsx'),
    ]);
  });

  it.each(ONE_HOME_VALUES.slice(1))(
    'finds %s in a test file outside src/content',
    (value) => {
      const folder = folderWith('jl-one-home-', {
        [join('components', '__test__', 'link.test.tsx')]:
          `const v = '${value}';`,
        [join(`${CONTENT_FOLDER}-old`, 'profile.ts')]: value,
      });
      expect(copiesOutsideContent(folder, ONE_HOME_VALUES)).toEqual([
        join(folder, 'components', '__test__', 'link.test.tsx'),
        join(folder, `${CONTENT_FOLDER}-old`, 'profile.ts'),
      ]);
    },
  );
});

describe('no phone number in the code of src/ (content I-03)', () => {
  it('the .ts and .tsx files of src/ hold none', () => {
    expect(filesWithAPhoneNumber('src')).toEqual([]);
  });

  it.each([['+63 912 345 6789'], ['(02) 8123-4567'], ['09123456789']])(
    'finds %s in a .ts file',
    (number) => {
      const folder = folderWith('jl-phone-', {
        ['contact.ts']: `export const phone = '${number}';`,
      });
      expect(filesWithAPhoneNumber(folder)).toEqual([
        join(folder, 'contact.ts'),
      ]);
    },
  );

  it.each([
    [ProfileUrl.LinkedIn],
    ['3,410'],
    ['oklch(0.985 0.003 250)'],
    ['2026-12'],
  ])('lets %s through', (text) => {
    const folder = folderWith('jl-phone-', {
      ['values.ts']: `export const value = '${text}';`,
    });
    expect(filesWithAPhoneNumber(folder)).toEqual([]);
  });

  it('reads only .ts and .tsx files', () => {
    const folder = folderWith('jl-phone-', {
      ['globals.css']: '+63 912 345 6789',
    });
    expect(filesWithAPhoneNumber(folder)).toEqual([]);
  });
});
