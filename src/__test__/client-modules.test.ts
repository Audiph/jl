import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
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

const VALUE_IMPORT =
  /^(?:import|export)\s+(?!type\b)(?:[^;'"]*?\bfrom\s*)?['"](\.[^'"]+)['"]/gm;
const DYNAMIC_IMPORT = /\bimport\(\s*['"](\.[^'"]+)['"]\s*\)/g;
const MODULE_ENDINGS: ReadonlyArray<string> = [
  '',
  '.ts',
  '.tsx',
  join('/', 'index.ts'),
  join('/', 'index.tsx'),
];
const COPY_MODULE = 'copy.ts';
const COPY_ADDRESS = join('components', 'copy-address.tsx');
const TYPE_IMPORT = "import type { ContactText } from '../copy';";
const VALUE_IMPORT_OF_COPY = "import { ContactText } from '../copy';";

const moduleOf = (importer: string, specifier: string): ReadonlyArray<string> =>
  MODULE_ENDINGS.map(
    (ending) => `${join(dirname(importer), specifier)}${ending}`,
  )
    .filter((path) => CODE_FILE.test(path) && existsSync(path))
    .slice(0, 1);

const valueImportsOf = (path: string): ReadonlyArray<string> => {
  const text = readFileSync(path, 'utf8');
  return [VALUE_IMPORT, DYNAMIC_IMPORT]
    .flatMap((pattern) => Array.from(text.matchAll(pattern)))
    .flatMap(([, specifier = '']) => moduleOf(path, specifier));
};

const modulesReachedFrom = (
  waiting: ReadonlyArray<string>,
  seen: ReadonlyArray<string> = [],
): ReadonlyArray<string> => {
  const [path, ...others] = waiting;
  if (path === undefined) return seen;
  return seen.includes(path)
    ? modulesReachedFrom(others, seen)
    : modulesReachedFrom([...others, ...valueImportsOf(path)], [...seen, path]);
};

const clientFilesOf = (folder: string): ReadonlyArray<string> =>
  filesMatching(folder, CODE_FILE).filter(
    (path) =>
      !TEST_PATH.test(relative(folder, path)) &&
      CLIENT_DIRECTIVE.test(readFileSync(path, 'utf8')),
  );

const clientFilesWithCopy = (folder: string): ReadonlyArray<string> =>
  clientFilesOf(folder)
    .filter((path) =>
      modulesReachedFrom([path]).includes(join(folder, COPY_MODULE)),
    )
    .map((path) => relative(folder, path));

const COPY_FILE: Readonly<Record<string, string>> = {
  [COPY_MODULE]: "export enum ContactText {\n  Heading = 'Write to me',\n}\n",
};

describe('a client file gets no value of src/copy.ts (index-home I-04)', () => {
  it('no client file of src/ imports one, by its own import or through a different module', () => {
    expect(clientFilesWithCopy('src')).toEqual([]);
  });

  it('reads the client files of src/ and follows their imports', () => {
    expect(clientFilesOf('src')).toContain(join('src', COPY_ADDRESS));
    expect(modulesReachedFrom([join('src', COPY_ADDRESS)])).toEqual(
      expect.arrayContaining([
        join('src', 'site.ts'),
        join('src', 'components', 'copy-icons.tsx'),
        join('src', 'components', 'copy-steps.ts'),
      ]),
    );
  });

  it('a copy of copy-address.tsx with a value import fails, and the committed one passes', () => {
    const source = readFileSync(join('src', COPY_ADDRESS), 'utf8');
    const changed = source.replace(TYPE_IMPORT, VALUE_IMPORT_OF_COPY);
    expect(changed, 'the change did not apply').not.toBe(source);
    const withSource = (text: string): string =>
      folderWith(FOLDER_PREFIX, { ...COPY_FILE, [COPY_ADDRESS]: text });
    expect(clientFilesWithCopy(withSource(source))).toEqual([]);
    expect(clientFilesWithCopy(withSource(changed))).toEqual([COPY_ADDRESS]);
  });

  it.each([
    [
      'an import on more than one line',
      "import {\n  ContactText,\n} from '../copy';",
    ],
    [
      'a type and a value in one import',
      "import { type A, ContactText } from '../copy';",
    ],
    ['an export from it', "export { ContactText } from '../copy';"],
    ['an import of all of it', "import * as copy from '../copy';"],
    ['an import with no name', "import '../copy';"],
    [
      'an import with its extension',
      "import { ContactText } from '../copy.ts';",
    ],
    ['a dynamic import', "const load = () => import('../copy');"],
  ])('%s in a client file fails', (_name, statement) => {
    const folder = folderWith(FOLDER_PREFIX, {
      ...COPY_FILE,
      [join('components', 'part.tsx')]: `'use client';\n\n${statement}\n`,
    });
    expect(clientFilesWithCopy(folder)).toEqual([
      join('components', 'part.tsx'),
    ]);
  });

  it('a client file that imports a module with a value import fails, with two modules between them and a circle of imports too', () => {
    const folder = folderWith(FOLDER_PREFIX, {
      ...COPY_FILE,
      [join('components', 'part.tsx')]:
        "'use client';\n\nimport { A } from './first';\n",
      [join('components', 'first.ts')]: "export { A } from './second';\n",
      [join('components', 'second.ts')]:
        "import { A as B } from './first';\nimport { ContactText } from '../copy';\nexport const A = { B, ContactText };\n",
    });
    expect(clientFilesWithCopy(folder)).toEqual([
      join('components', 'part.tsx'),
    ]);
  });

  it('a server file with a value import, and a client file with a type of it, pass', () => {
    const folder = folderWith(FOLDER_PREFIX, {
      ...COPY_FILE,
      [join('components', 'server.tsx')]: `${VALUE_IMPORT_OF_COPY}\n`,
      [join('components', 'part.tsx')]:
        "'use client';\n\nimport type { ContactText } from '../copy';\nexport type { ContactText } from '../copy';\n",
    });
    expect(clientFilesWithCopy(folder)).toEqual([]);
  });
});
