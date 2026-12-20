import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { onTestFinished } from 'vitest';

const SHA_LENGTH = 40;

export const NOT_FOUND = -1;

export const GENERATED_BUTTON = join('src', 'components', 'ui', 'button.tsx');

export const shaOf = (character: string): string =>
  character.repeat(SHA_LENGTH);

export const temporaryFolder = (prefix: string): string => {
  const made = realpathSync(mkdtempSync(join(tmpdir(), prefix)));
  onTestFinished(() => rmSync(made, { recursive: true, force: true }));
  return made;
};

export const folderWith = (
  prefix: string,
  files: Readonly<Record<string, string | Uint8Array>>,
): string => {
  const folder = temporaryFolder(prefix);
  Object.entries(files).forEach(([path, content]) => {
    mkdirSync(join(folder, path, '..'), { recursive: true });
    writeFileSync(join(folder, path), content);
  });
  return folder;
};

export const filesIn = (folder: string): ReadonlyArray<string> =>
  readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name))
    .toSorted();

const GIT_VARIABLE_PREFIX = 'GIT_';

export const withoutGitVariables = <
  Environment extends Readonly<Record<string, string | undefined>>,
>(
  environment: Environment,
): Environment => ({
  ...environment,
  ...Object.fromEntries(
    Object.keys(environment)
      .filter((name) => name.startsWith(GIT_VARIABLE_PREFIX))
      .map((name) => [name, undefined]),
  ),
});

export const OUTSIDE_GIT = withoutGitVariables(process.env);
