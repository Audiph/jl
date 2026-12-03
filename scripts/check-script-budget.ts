import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { brotliCompressSync } from 'node:zlib';
import { ExitCode } from './exit-code.ts';

export const OUT_FOLDER = 'out';
export const HOME_PAGE = 'index.html';
export const STATIC_FOLDER = join('_next', 'static');
export const FIRST_LOAD_LIMIT_BYTES = 200_000;
export const AFTER_HYDRATION_LIMIT_BYTES = 60_000;
export const GSAP_MARKER = 'GSAP target ';

const SCRIPT_TAG = /<script\b[^>]*>/gi;
const SOURCE_ATTRIBUTE = /\ssrc=["']([^"']+)["']/i;
const NO_MODULE_ATTRIBUTE = /\snomodule(?=[\s=>/])/i;
const QUERY_OR_FRAGMENT = /[?#].*$/;
const LEADING_SLASH = /^\/+/;
const HTML_FILE = /\.html$/;
const SCRIPT_FILE = /\.js$/;

export const Budget = {
  FirstLoad: 'R-01',
  AfterHydration: 'R-02',
} as const;
export type Budget = (typeof Budget)[keyof typeof Budget];

export interface NamedScript {
  readonly src: string;
  readonly noModule: boolean;
}

export interface MeasuredFile {
  readonly path: string;
  readonly bytes: number;
}

export interface BudgetProblem {
  readonly budget: Budget;
  readonly message: string;
}

export interface BudgetReport {
  readonly firstLoad: ReadonlyArray<MeasuredFile>;
  readonly afterHydration: ReadonlyArray<MeasuredFile>;
  readonly problems: ReadonlyArray<BudgetProblem>;
}

export const scriptsNamedBy = (html: string): ReadonlyArray<NamedScript> =>
  Array.from(html.matchAll(SCRIPT_TAG)).flatMap(([tag]) => {
    const src = SOURCE_ATTRIBUTE.exec(tag)?.[1];
    return src === undefined
      ? []
      : [{ src, noModule: NO_MODULE_ATTRIBUTE.test(tag) }];
  });

export const fileOfSource = (outFolder: string, src: string): string =>
  join(
    outFolder,
    src.replace(QUERY_OR_FRAGMENT, '').replace(LEADING_SLASH, ''),
  );

export const brotliBytes = (content: Buffer): number =>
  brotliCompressSync(content).length;

const filesIn = (folder: string, pattern: RegExp): ReadonlyArray<string> =>
  existsSync(folder)
    ? readdirSync(folder, { recursive: true, encoding: 'utf8' })
        .filter((path) => pattern.test(path))
        .map((path) => join(folder, path))
        .toSorted()
    : [];

const unique = (paths: ReadonlyArray<string>): ReadonlyArray<string> =>
  Array.from(new Set(paths));

const totalOf = (files: ReadonlyArray<MeasuredFile>): number =>
  files.reduce((sum, file) => sum + file.bytes, 0);

const overLimit = (
  budget: Budget,
  files: ReadonlyArray<MeasuredFile>,
  limit: number,
  what: string,
): ReadonlyArray<BudgetProblem> =>
  totalOf(files) > limit
    ? [
        {
          budget,
          message: `${what} are ${totalOf(files)} bytes in Brotli, more than ${limit}: ${files.map((file) => file.path).join(', ')}`,
        },
      ]
    : [];

const missingProblems = (
  paths: ReadonlyArray<string>,
): ReadonlyArray<BudgetProblem> =>
  paths
    .filter((path) => !existsSync(path))
    .map((path) => ({
      budget: Budget.FirstLoad,
      message: `${path} is named by an HTML file and is not in the export`,
    }));

const gsapProblems = (
  paths: ReadonlyArray<string>,
): ReadonlyArray<BudgetProblem> =>
  paths
    .filter(
      (path) =>
        existsSync(path) && readFileSync(path, 'utf8').includes(GSAP_MARKER),
    )
    .map((path) => ({
      budget: Budget.FirstLoad,
      message: `${path} is named by ${HOME_PAGE} and holds GSAP`,
    }));

const measured = (paths: ReadonlyArray<string>): ReadonlyArray<MeasuredFile> =>
  paths
    .filter((path) => existsSync(path))
    .map((path) => ({ path, bytes: brotliBytes(readFileSync(path)) }));

export const checkBudget = (outFolder: string): BudgetReport => {
  const homeScripts = scriptsNamedBy(
    readFileSync(join(outFolder, HOME_PAGE), 'utf8'),
  );
  const homeFiles = unique(
    homeScripts.map((script) => fileOfSource(outFolder, script.src)),
  );
  const firstLoad = measured(
    unique(
      homeScripts
        .filter((script) => !script.noModule)
        .map((script) => fileOfSource(outFolder, script.src)),
    ),
  );
  const namedFiles = new Set(
    filesIn(outFolder, HTML_FILE).flatMap((page) =>
      scriptsNamedBy(readFileSync(page, 'utf8')).map((script) =>
        fileOfSource(outFolder, script.src),
      ),
    ),
  );
  const afterHydration = measured(
    filesIn(join(outFolder, STATIC_FOLDER), SCRIPT_FILE).filter(
      (path) => !namedFiles.has(path),
    ),
  );
  return {
    firstLoad,
    afterHydration,
    problems: [
      ...missingProblems(Array.from(namedFiles)),
      ...gsapProblems(homeFiles),
      ...overLimit(
        Budget.FirstLoad,
        firstLoad,
        FIRST_LOAD_LIMIT_BYTES,
        `The scripts that ${HOME_PAGE} loads in a modern browser`,
      ),
      ...overLimit(
        Budget.AfterHydration,
        afterHydration,
        AFTER_HYDRATION_LIMIT_BYTES,
        'The scripts that no HTML file names',
      ),
    ],
  };
};

const printFiles = (
  title: string,
  files: ReadonlyArray<MeasuredFile>,
  limit: number,
): void => {
  console.log(`${title}: ${totalOf(files)} of ${limit} bytes in Brotli`);
  files.forEach((file) => console.log(`  ${file.bytes}\t${file.path}`));
};

const main = (): ExitCode => {
  if (!existsSync(join(OUT_FOLDER, HOME_PAGE))) {
    console.log(
      `::error title=${Budget.FirstLoad}::${join(OUT_FOLDER, HOME_PAGE)} is missing: run npm run build.`,
    );
    return ExitCode.Failure;
  }
  const report = checkBudget(OUT_FOLDER);
  printFiles(
    `First load of ${HOME_PAGE}, without the noModule scripts`,
    report.firstLoad,
    FIRST_LOAD_LIMIT_BYTES,
  );
  printFiles(
    'After hydration, the scripts that no HTML file names',
    report.afterHydration,
    AFTER_HYDRATION_LIMIT_BYTES,
  );
  report.problems.forEach((problem) =>
    console.log(`::error title=${problem.budget}::${problem.message}`),
  );
  return report.problems.length === 0 ? ExitCode.Success : ExitCode.Failure;
};

if (import.meta.main) process.exit(main());
