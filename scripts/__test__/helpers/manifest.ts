import { readFileSync } from 'node:fs';

export interface Engines {
  readonly node: string;
}

export interface Manifest {
  readonly engines: Engines;
  readonly scripts: Readonly<Record<string, string>>;
  readonly imports: Readonly<Record<string, string>>;
  readonly dependencies: Readonly<Record<string, string>>;
  readonly devDependencies: Readonly<Record<string, string>>;
}

export const MANIFEST_FILE = 'package.json';

export const readManifest = (): Manifest =>
  JSON.parse(readFileSync(MANIFEST_FILE, 'utf8')) as Manifest;
