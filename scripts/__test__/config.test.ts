import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import nextConfig from '../../next.config.ts';
import { workflowProblems } from './helpers/workflow.ts';

interface Engines {
  readonly node: string;
}

interface Manifest {
  readonly engines: Engines;
}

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

const FULL_VERSION = /^(\d+)\.\d+\.\d+$/;
const PINNED_ACTION =
  /^\s*(-\s+)?uses:\s*[\w.-]+\/[\w./-]+@[0-9a-f]{40} # v\d[\w.-]*$/;
const USES_LINE = /^\s*(-\s+)?uses:/;
const TOP_LEVEL_LINE = /^\S/;
const KEY_OF_A_BLOCK = /^ {2}\S/;
const NOT_FOUND = -1;

const nvmrc = readFileSync('.nvmrc', 'utf8');
const manifest = JSON.parse(readFileSync('package.json', 'utf8')) as Manifest;
const tsconfig = JSON.parse(readFileSync('tsconfig.json', 'utf8')) as TsConfig;
const ci = readFileSync('.github/workflows/ci.yml', 'utf8');

const keysOfBlock = (yaml: string, key: string): ReadonlyArray<string> => {
  const lines = yaml.split('\n');
  const start = lines.indexOf(`${key}:`);
  if (start === NOT_FOUND) return [];
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((line) => TOP_LEVEL_LINE.test(line));
  return (end === NOT_FOUND ? rest : rest.slice(0, end))
    .filter((line) => KEY_OF_A_BLOCK.test(line))
    .map((line) => line.trim());
};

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

describe('the site needs no server (I-03)', () => {
  it('next build writes a static export', () => {
    expect(nextConfig.output).toBe('export');
  });
});

describe('the workflow CI cannot write and reads no secret (I-04)', () => {
  it('runs on pull_request only', () => {
    expect(keysOfBlock(ci, 'on')).toEqual(['pull_request:']);
  });

  it('has one permissions block, contents: read, and reads no secret', () => {
    expect(workflowProblems(ci, [])).toEqual([]);
  });

  it('checks out without keeping the token', () => {
    expect(ci).toContain('persist-credentials: false');
  });

  it('pins each action to a SHA, with its version after it', () => {
    const uses = ci.split('\n').filter((line) => USES_LINE.test(line));
    expect(uses.length).toBeGreaterThan(0);
    expect(uses.filter((line) => !PINNED_ACTION.test(line))).toEqual([]);
  });

  it('has the job checks, which the branch rule on main names', () => {
    expect(keysOfBlock(ci, 'jobs')).toEqual(['checks:']);
  });
});
