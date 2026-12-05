import { readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { filesMatching } from '../../scripts/files.ts';
import { folderWith } from '../../scripts/__test__/helpers/files.ts';

const CODE_FILE = /\.tsx?$/;
const TEST_PATH = /(^|\/)__test__\//;
const CLIENT_DIRECTIVE = /^'use client';/;
const EXPORTED_ENUM = /^export enum (\w+)/gm;
const FOLDER_PREFIX = 'jl-client-modules-';

const enumsOfClientModules = (folder: string): ReadonlyArray<string> =>
  filesMatching(folder, CODE_FILE)
    .filter((path) => !TEST_PATH.test(relative(folder, path)))
    .flatMap((path) => {
      const text = readFileSync(path, 'utf8');
      return CLIENT_DIRECTIVE.test(text)
        ? Array.from(
            text.matchAll(EXPORTED_ENUM),
            (match) => `${relative(folder, path)} ${match[1]}`,
          )
        : [];
    });

describe('a client module exports no enum (home-sections, the Entrance of the export)', () => {
  it('no file of src/ that starts with use client exports an enum, because a server component reads it as a client reference and not as its value', () => {
    expect(enumsOfClientModules('src')).toEqual([]);
  });

  it('finds an enum exported by a client module, and lets one through in a module with no directive and in a test', () => {
    const folder = folderWith(FOLDER_PREFIX, {
      [join('components', 'entrance.tsx')]:
        "'use client';\n\nexport enum EntranceElement {\n  Section = 'section',\n}\n",
      [join('motion', 'settings.ts')]:
        "export enum EntranceForm {\n  Section = 'section',\n}\n",
      [join('components', '__test__', 'entrance.test.tsx')]:
        "'use client';\nexport enum Fixture {\n  One = 'one',\n}\n",
    });
    expect(enumsOfClientModules(folder)).toEqual([
      `${join('components', 'entrance.tsx')} EntranceElement`,
    ]);
  });
});
