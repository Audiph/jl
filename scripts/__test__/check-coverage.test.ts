import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import config from '../../vitest.config.ts';
import {
  CoverageProblem,
  findCoverageProblems,
  isTestPath,
  relativeSummary,
  sourceFilesIn,
  type FileCoverage,
} from '../check-coverage.ts';
import { COVERAGE_EXEMPTIONS } from '../coverage-exemptions.ts';
import { ExitCode } from '../exit-code.ts';
import { temporaryFolder } from './helpers/files.ts';

const THRESHOLD_PERCENT = 90;
const LINES_OF_THE_FILE = 12;
const SCRIPT = resolve('scripts/check-coverage.ts');
const FOLDER_PREFIX = 'jl-coverage-';

const record = (covered: number, total = LINES_OF_THE_FILE): FileCoverage => ({
  lines: { total, covered },
  functions: { total: Math.min(total, 1), covered: Math.min(covered, 1) },
});

const TESTED = 'src/tested.ts';
const UNTESTED = 'src/untested.ts';
const DECLARATIVE = 'src/types.ts';
const EXEMPT = 'src/main.ts';
const MEASURED_ONLY = 'src/worker.mts';
const importedOnly: FileCoverage = {
  lines: { total: LINES_OF_THE_FILE, covered: 1 },
  functions: { total: 1, covered: 0 },
};
const exemption = { file: EXEMPT, reason: 'It runs in a process of its own.' };

describe('findCoverageProblems: a source file that no test runs', () => {
  it('finds nothing when each file has a line that a test ran, or no line at all', () => {
    expect(
      findCoverageProblems(
        [TESTED, DECLARATIVE, EXEMPT],
        { [TESTED]: record(1), [DECLARATIVE]: record(0, 0) },
        [exemption],
      ),
    ).toEqual([]);
  });

  it('finds a file with code and no line run, which a total above the threshold hides', () => {
    expect(
      findCoverageProblems(
        [TESTED, UNTESTED],
        { [TESTED]: record(LINES_OF_THE_FILE), [UNTESTED]: record(0) },
        [],
      ),
    ).toEqual([{ file: UNTESTED, problem: CoverageProblem.NothingRun }]);
  });

  it('finds a file that a test only imports: its lines at the top ran, and none of its functions', () => {
    expect(
      findCoverageProblems(
        [TESTED, UNTESTED],
        { [TESTED]: record(1), [UNTESTED]: importedOnly },
        [],
      ),
    ).toEqual([{ file: UNTESTED, problem: CoverageProblem.NoFunctionRun }]);
  });

  it('finds a measured file that no test runs, also when it is not a source file of the folder', () => {
    expect(
      findCoverageProblems(
        [TESTED],
        { [TESTED]: record(1), [MEASURED_ONLY]: record(0) },
        [],
      ),
    ).toEqual([{ file: MEASURED_ONLY, problem: CoverageProblem.NothingRun }]);
  });

  it('finds a file that is in no record at all', () => {
    expect(
      findCoverageProblems([TESTED, UNTESTED], { [TESTED]: record(1) }, []),
    ).toEqual([{ file: UNTESTED, problem: CoverageProblem.NoRecord }]);
  });

  it('lets an exempt file through with no record', () => {
    expect(
      findCoverageProblems([TESTED, EXEMPT], { [TESTED]: record(1) }, [
        exemption,
      ]),
    ).toEqual([]);
  });

  it('finds an exemption of a file that is gone, and one of a file that is measured', () => {
    expect(
      findCoverageProblems([TESTED], { [TESTED]: record(1) }, [exemption]),
    ).toEqual([{ file: EXEMPT, problem: CoverageProblem.ExemptButMissing }]);
    expect(
      findCoverageProblems(
        [TESTED, EXEMPT],
        { [TESTED]: record(1), [EXEMPT]: record(1) },
        [exemption],
      ),
    ).toEqual([{ file: EXEMPT, problem: CoverageProblem.ExemptButMeasured }]);
  });
});

describe('the summary that the coverage tool writes', () => {
  it('is read by the full path from the root, without its total', () => {
    expect(
      relativeSummary(
        {
          total: record(1),
          '/work/jl/src/app/page.tsx': record(1),
          '/work/jl/src/types.ts': record(0, 0),
        },
        '/work/jl',
      ),
    ).toEqual({
      'src/app/page.tsx': record(1),
      'src/types.ts': record(0, 0),
    });
  });
});

describe('the source files that must have a record', () => {
  it('are the code files of the folder, without the test folders and the declaration files', () => {
    const folder = join(temporaryFolder(FOLDER_PREFIX), 'src');
    mkdirSync(join(folder, 'app', '__test__'), { recursive: true });
    mkdirSync(join(folder, '__test__', 'helpers'), { recursive: true });
    [
      'index.ts',
      'notes.md',
      'app/page.tsx',
      'app/__test__/page.test.tsx',
      '__test__/helpers/fakes.ts',
      '__test__/setup.ts',
      'types.d.ts',
      'worker.d.mts',
      'worker.mts',
      'legacy.js',
      'legacy.jsx',
    ].forEach((path) => writeFileSync(join(folder, path), ''));
    expect(sourceFilesIn(folder)).toEqual([
      join(folder, 'app/page.tsx'),
      join(folder, 'index.ts'),
      join(folder, 'legacy.js'),
      join(folder, 'legacy.jsx'),
      join(folder, 'worker.mts'),
    ]);
  });

  it('isTestPath is true for a path under a __test__ folder of the folder, at any depth, and false for a name that only contains it', () => {
    expect(
      [
        'src/app/__test__/page.test.tsx',
        'src/__test__/helpers/look.ts',
        'src/app/page.tsx',
        'src/app/__test__page.tsx',
      ].map((path) => isTestPath('src', path)),
    ).toEqual([true, true, false, false]);
  });

  it('the script fails, and says what to run, when there is no summary', () => {
    const result = spawnSync(process.execPath, [SCRIPT], {
      cwd: temporaryFolder(FOLDER_PREFIX),
      encoding: 'utf8',
    });
    expect(result.status).toBe(ExitCode.Failure);
    expect(result.stderr).toContain('run npm run test:coverage');
  });

  it('the script passes, and counts the files, when a test runs each one', () => {
    const dir = temporaryFolder(FOLDER_PREFIX);
    mkdirSync(join(dir, 'src'));
    mkdirSync(join(dir, 'coverage'));
    writeFileSync(join(dir, TESTED), '');
    writeFileSync(
      join(dir, 'coverage', 'coverage-summary.json'),
      JSON.stringify({ total: record(1), [join(dir, TESTED)]: record(1) }),
    );
    const result = spawnSync(process.execPath, [SCRIPT], {
      cwd: dir,
      encoding: 'utf8',
    });
    expect(result.status, result.stderr).toBe(ExitCode.Success);
    expect(result.stdout).toBe(
      '1 source files checked for a coverage record, 0 exempt, 0 problems.\n',
    );
  });

  it('the script fails on a source file that no test runs, and names it', () => {
    const dir = temporaryFolder(FOLDER_PREFIX);
    mkdirSync(join(dir, 'src'));
    mkdirSync(join(dir, 'coverage'));
    writeFileSync(join(dir, UNTESTED), '');
    writeFileSync(
      join(dir, 'coverage', 'coverage-summary.json'),
      JSON.stringify({ [join(dir, UNTESTED)]: record(0) }),
    );
    const result = spawnSync(process.execPath, [SCRIPT], {
      cwd: dir,
      encoding: 'utf8',
    });
    expect(result.status).toBe(ExitCode.Failure);
    expect(result.stderr).toContain(
      `${UNTESTED} ${CoverageProblem.NothingRun}.`,
    );
  });

  it('the script fails on a .tsx file that is in no record', () => {
    const dir = temporaryFolder(FOLDER_PREFIX);
    mkdirSync(join(dir, 'src', 'app'), { recursive: true });
    mkdirSync(join(dir, 'coverage'));
    writeFileSync(join(dir, 'src', 'app', 'page.tsx'), '');
    writeFileSync(
      join(dir, 'coverage', 'coverage-summary.json'),
      JSON.stringify({ total: record(1) }),
    );
    const result = spawnSync(process.execPath, [SCRIPT], {
      cwd: dir,
      encoding: 'utf8',
    });
    expect(result.status).toBe(ExitCode.Failure);
    expect(result.stderr).toContain(
      `src/app/page.tsx ${CoverageProblem.NoRecord}.`,
    );
  });
});

describe('the exemptions and the threshold of this repository', () => {
  it('no file of src is exempt', () => {
    expect(COVERAGE_EXEMPTIONS).toEqual([]);
  });

  it('the coverage run counts every file of src, and leaves out the test folders', () => {
    const coverage = config.test?.coverage;
    expect(coverage).toMatchObject({ include: ['src/**'] });
    expect(coverage && 'exclude' in coverage ? coverage.exclude : []).toEqual([
      '**/__test__/**',
    ]);
  });

  it('a run under 90% of the lines or of the functions fails', () => {
    expect(config.test?.coverage).toMatchObject({
      thresholds: { lines: THRESHOLD_PERCENT, functions: THRESHOLD_PERCENT },
    });
  });
});
