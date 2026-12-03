import { readdirSync } from 'node:fs';
import { join } from 'node:path';

export const filesMatching = (
  folder: string,
  pattern: RegExp,
): ReadonlyArray<string> =>
  readdirSync(folder, { recursive: true, encoding: 'utf8' })
    .filter((path) => pattern.test(path))
    .map((path) => join(folder, path))
    .toSorted();
