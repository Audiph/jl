import { existsSync, readFileSync } from 'node:fs';
import { relative } from 'node:path';
import {
  COVERAGE_EXEMPTIONS,
  type CoverageExemption,
} from './coverage-exemptions.ts';
import { ExitCode } from './exit-code.ts';
import { filesMatching } from './files.ts';

export const SOURCE_FOLDER = 'src';
export const TEST_FOLDER = '__test__';
const SOURCE_FILE = /\.[cm]?[jt]sx?$/;
const DECLARATION_FILE = /\.d\.[cm]?ts$/;
const SUMMARY_PATH = 'coverage/coverage-summary.json';
const TOTAL_KEY = 'total';

export interface Counted {
  readonly total: number;
  readonly covered: number;
}

export interface FileCoverage {
  readonly lines: Counted;
  readonly functions: Counted;
}

export type CoverageSummary = Readonly<Record<string, FileCoverage>>;

export const CoverageProblem = {
  NoRecord: 'has no coverage record',
  NothingRun: 'has code, and no test runs a line of it',
  NoFunctionRun: 'has functions, and no test runs one of them',
  ExemptButMissing: 'is exempt, and the file does not exist',
  ExemptButMeasured: 'is exempt, and has a coverage record',
} as const;
export type CoverageProblem =
  (typeof CoverageProblem)[keyof typeof CoverageProblem];

export interface CoverageFinding {
  readonly file: string;
  readonly problem: CoverageProblem;
}

const noneRun = (counted: Counted): boolean =>
  counted.total > 0 && counted.covered === 0;

const problemOf = (
  record: FileCoverage | undefined,
): CoverageProblem | undefined => {
  if (!record) return CoverageProblem.NoRecord;
  if (noneRun(record.lines)) return CoverageProblem.NothingRun;
  return noneRun(record.functions) ? CoverageProblem.NoFunctionRun : undefined;
};

const exemptionProblem = (
  file: string,
  sourceFiles: ReadonlyArray<string>,
  summary: CoverageSummary,
): CoverageProblem | undefined => {
  if (!sourceFiles.includes(file)) return CoverageProblem.ExemptButMissing;
  return file in summary ? CoverageProblem.ExemptButMeasured : undefined;
};

const findingsOf = (
  file: string,
  problem: CoverageProblem | undefined,
): ReadonlyArray<CoverageFinding> =>
  problem === undefined ? [] : [{ file, problem }];

export const findCoverageProblems = (
  sourceFiles: ReadonlyArray<string>,
  summary: CoverageSummary,
  exemptions: ReadonlyArray<CoverageExemption>,
): ReadonlyArray<CoverageFinding> => {
  const exempt = exemptions.map((exemption) => exemption.file);
  const measuredOnly = Object.keys(summary).filter(
    (file) => !sourceFiles.includes(file),
  );
  return sourceFiles
    .concat(measuredOnly)
    .filter((file) => !exempt.includes(file))
    .flatMap((file) => findingsOf(file, problemOf(summary[file])))
    .concat(
      exempt.flatMap((file) =>
        findingsOf(file, exemptionProblem(file, sourceFiles, summary)),
      ),
    );
};

export const relativeSummary = (
  summary: CoverageSummary,
  root: string,
): CoverageSummary =>
  Object.fromEntries(
    Object.entries(summary)
      .filter(([path]) => path !== TOTAL_KEY)
      .map(([path, record]) => [relative(root, path), record]),
  );

export const isTestPath = (folder: string, path: string): boolean =>
  relative(folder, path).split('/').includes(TEST_FOLDER);

export const sourceFilesIn = (folder: string): ReadonlyArray<string> =>
  filesMatching(folder, SOURCE_FILE).filter(
    (path) => !DECLARATION_FILE.test(path) && !isTestPath(folder, path),
  );

const main = (): ExitCode => {
  if (!existsSync(SUMMARY_PATH)) {
    console.error(`${SUMMARY_PATH} is missing: run npm run test:coverage.`);
    return ExitCode.Failure;
  }
  const summary = relativeSummary(
    JSON.parse(readFileSync(SUMMARY_PATH, 'utf8')) as CoverageSummary,
    process.cwd(),
  );
  const sources = sourceFilesIn(SOURCE_FOLDER);
  const findings = findCoverageProblems(sources, summary, COVERAGE_EXEMPTIONS);
  findings.forEach((finding) =>
    console.error(`${finding.file} ${finding.problem}.`),
  );
  console.log(
    `${sources.length} source files checked for a coverage record, ${COVERAGE_EXEMPTIONS.length} exempt, ${findings.length} problems.`,
  );
  return findings.length === 0 ? ExitCode.Success : ExitCode.Failure;
};

if (import.meta.main) process.exit(main());
