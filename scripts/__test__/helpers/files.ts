import { mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { onTestFinished } from 'vitest';

const SHA_LENGTH = 40;

export const shaOf = (character: string): string =>
  character.repeat(SHA_LENGTH);

export const temporaryFolder = (prefix: string): string => {
  const made = realpathSync(mkdtempSync(join(tmpdir(), prefix)));
  onTestFinished(() => rmSync(made, { recursive: true, force: true }));
  return made;
};
