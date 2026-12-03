import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  AFTER_HYDRATION_LIMIT_BYTES,
  Budget,
  checkBudget,
  fileOfSource,
  FIRST_LOAD_LIMIT_BYTES,
  GSAP_MARKER,
  HOME_PAGE,
  scriptsNamedBy,
} from '../check-script-budget.ts';
import { ExitCode } from '../exit-code.ts';
import { temporaryFolder } from './helpers/files.ts';

const SCRIPT = resolve('scripts/check-script-budget.ts');
const FOLDER_PREFIX = 'jl-budget-';
const SMALL_BYTES = 2_000;
const CHUNKS = '/_next/static/chunks';
const GSAP_CORE = 'node_modules/gsap/dist/gsap.min.js';

interface Fixture {
  readonly pages: Readonly<Record<string, string>>;
  readonly scripts: Readonly<Record<string, Buffer | string>>;
}

const incompressible = (bytes: number): Buffer => randomBytes(bytes);

const tag = (src: string, attributes = ''): string =>
  `<script src="${src}" async=""${attributes}></script>`;

const exportOf = ({ pages, scripts }: Fixture): string => {
  const out = temporaryFolder(FOLDER_PREFIX);
  Object.entries({ ...pages, ...scripts }).forEach(([path, content]) => {
    const file = join(out, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, content);
  });
  return out;
};

const problemsOf = (fixture: Fixture) =>
  checkBudget(exportOf(fixture)).problems;

const runIn = (root: string) =>
  spawnSync(process.execPath, [SCRIPT], { cwd: root, encoding: 'utf8' });

describe('scriptsNamedBy: a script is named by the src of a script element', () => {
  it('reads each src, and marks the noModule ones', () => {
    expect(
      scriptsNamedBy(
        `<head>${tag(`${CHUNKS}/a.js`)}${tag(`${CHUNKS}/poly.js`, ' noModule=""')}<script>self.__next_f.push([1,"${CHUNKS}/late.js"])</script><link rel="preload" as="script" href="${CHUNKS}/b.js"/></head>`,
      ),
    ).toEqual([
      { src: `${CHUNKS}/a.js`, noModule: false },
      { src: `${CHUNKS}/poly.js`, noModule: true },
    ]);
  });

  it('maps a src to its file in the export, without a query', () => {
    expect(fileOfSource('out', `${CHUNKS}/a.js?dpl=1`)).toBe(
      join('out', '_next/static/chunks/a.js'),
    );
  });
});

describe('the first load of index.html (motion-foundation R-01)', () => {
  it('passes under 200,000 bytes', () => {
    expect(
      problemsOf({
        pages: { [HOME_PAGE]: tag(`${CHUNKS}/a.js`) },
        scripts: { [`${CHUNKS}/a.js`]: incompressible(SMALL_BYTES) },
      }),
    ).toEqual([]);
  });

  it('fails over 200,000 bytes, and names the files', () => {
    const problems = problemsOf({
      pages: { [HOME_PAGE]: tag(`${CHUNKS}/a.js`) + tag(`${CHUNKS}/b.js`) },
      scripts: {
        [`${CHUNKS}/a.js`]: incompressible(FIRST_LOAD_LIMIT_BYTES / 2),
        [`${CHUNKS}/b.js`]: incompressible(FIRST_LOAD_LIMIT_BYTES / 2),
      },
    });
    expect(problems.map((problem) => problem.budget)).toEqual([
      Budget.FirstLoad,
    ]);
    expect(problems[0]?.message).toContain('a.js');
    expect(problems[0]?.message).toContain('b.js');
  });

  it('does not count a noModule script', () => {
    const report = checkBudget(
      exportOf({
        pages: {
          [HOME_PAGE]:
            tag(`${CHUNKS}/a.js`) + tag(`${CHUNKS}/poly.js`, ' noModule=""'),
        },
        scripts: {
          [`${CHUNKS}/a.js`]: incompressible(SMALL_BYTES),
          [`${CHUNKS}/poly.js`]: incompressible(FIRST_LOAD_LIMIT_BYTES),
        },
      }),
    );
    expect(report.problems).toEqual([]);
    expect(report.firstLoad.map((file) => file.path)).toEqual([
      expect.stringMatching(/a\.js$/),
    ]);
  });

  it('fails when a script that index.html names holds GSAP', () => {
    const problems = problemsOf({
      pages: { [HOME_PAGE]: tag(`${CHUNKS}/a.js`) },
      scripts: {
        [`${CHUNKS}/a.js`]: `var t=function(e){T("${GSAP_MARKER}"+e+" not found.")};`,
      },
    });
    expect(problems).toEqual([
      {
        budget: Budget.FirstLoad,
        message: expect.stringContaining('holds GSAP'),
      },
    ]);
  });

  it('fails when an HTML file names a script that is not in the export', () => {
    expect(
      problemsOf({
        pages: { [HOME_PAGE]: tag(`${CHUNKS}/gone.js`) },
        scripts: {},
      }),
    ).toEqual([
      {
        budget: Budget.FirstLoad,
        message: expect.stringContaining('gone.js'),
      },
    ]);
  });

  it('the marker is a string of the GSAP core of the installed package', () => {
    expect(readFileSync(GSAP_CORE, 'utf8')).toContain(GSAP_MARKER);
  });
});

describe('the scripts loaded after hydration (motion-foundation R-02)', () => {
  it('counts a file that no HTML file names, and not one that an HTML file names', () => {
    const report = checkBudget(
      exportOf({
        pages: {
          [HOME_PAGE]: tag(`${CHUNKS}/a.js`),
          '404.html': tag(`${CHUNKS}/b.js`),
        },
        scripts: {
          [`${CHUNKS}/a.js`]: incompressible(SMALL_BYTES),
          [`${CHUNKS}/b.js`]: incompressible(SMALL_BYTES),
          [`${CHUNKS}/late.js`]: incompressible(SMALL_BYTES),
        },
      }),
    );
    expect(report.afterHydration.map((file) => file.path)).toEqual([
      expect.stringMatching(/late\.js$/),
    ]);
  });

  it('a path in a link element or in the inline payload is not a name', () => {
    const report = checkBudget(
      exportOf({
        pages: {
          [HOME_PAGE]: `${tag(`${CHUNKS}/a.js`)}<link rel="preload" href="${CHUNKS}/late.js"/><script>self.__next_f.push([1,"${CHUNKS}/late.js"])</script>`,
        },
        scripts: {
          [`${CHUNKS}/a.js`]: incompressible(SMALL_BYTES),
          [`${CHUNKS}/late.js`]: incompressible(SMALL_BYTES),
        },
      }),
    );
    expect(report.afterHydration.map((file) => file.path)).toEqual([
      expect.stringMatching(/late\.js$/),
    ]);
  });

  it('fails over 60,000 bytes, and names each file', () => {
    const problems = problemsOf({
      pages: { [HOME_PAGE]: tag(`${CHUNKS}/a.js`) },
      scripts: {
        [`${CHUNKS}/a.js`]: incompressible(SMALL_BYTES),
        [`${CHUNKS}/late-one.js`]: incompressible(
          AFTER_HYDRATION_LIMIT_BYTES / 2,
        ),
        [`${CHUNKS}/late-two.js`]: incompressible(
          AFTER_HYDRATION_LIMIT_BYTES / 2,
        ),
      },
    });
    expect(problems.map((problem) => problem.budget)).toEqual([
      Budget.AfterHydration,
    ]);
    expect(problems[0]?.message).toContain('late-one.js');
    expect(problems[0]?.message).toContain('late-two.js');
  });
});

describe('the CI step', () => {
  it('prints each file with its size and exits 0 inside both budgets', () => {
    const root = exportOf({
      pages: { [`out/${HOME_PAGE}`]: tag(`${CHUNKS}/a.js`) },
      scripts: {
        [`out${CHUNKS}/a.js`]: incompressible(SMALL_BYTES),
        [`out${CHUNKS}/late.js`]: incompressible(SMALL_BYTES),
      },
    });
    const run = runIn(root);
    expect(run.status).toBe(ExitCode.Success);
    expect(run.stdout).toMatch(/First load of index\.html.*of 200000/);
    expect(run.stdout).toMatch(/After hydration.*of 60000/);
    expect(run.stdout).toContain('a.js');
    expect(run.stdout).toContain('late.js');
  });

  it('fails when the export has no index.html', () => {
    const run = runIn(temporaryFolder(FOLDER_PREFIX));
    expect(run.status).toBe(ExitCode.Failure);
    expect(run.stdout).toContain(`::error title=${Budget.FirstLoad}::`);
  });

  it('fails with an ::error line that names the budget', () => {
    const root = exportOf({
      pages: { [`out/${HOME_PAGE}`]: tag(`${CHUNKS}/a.js`) },
      scripts: {
        [`out${CHUNKS}/a.js`]: incompressible(FIRST_LOAD_LIMIT_BYTES + 1),
      },
    });
    const run = runIn(root);
    expect(run.status).toBe(ExitCode.Failure);
    expect(run.stdout).toContain(`::error title=${Budget.FirstLoad}::`);
  });
});
