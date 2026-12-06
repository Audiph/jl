import { spawnSync } from 'node:child_process';
import { rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  CHECK_ID,
  checkResumePdf,
  compareResume,
  END_OF_TEXT,
  firstDifference,
  MALFORMED_STAMP,
  missingFile,
  PDF_CHANGED,
  textChanged,
} from '../check-resume-pdf.ts';
import { ExitCode } from '../exit-code.ts';
import {
  pageText,
  RESUME_HTML,
  RESUME_PDF,
  RESUME_STAMP,
  sha256,
  stampJson,
} from '../resume-pdf.ts';
import { folderWith } from './helpers/files.ts';

const SCRIPT = resolve('scripts/check-resume-pdf.ts');
const FOLDER_PREFIX = 'jl-check-resume-';
const MAKE_COMMAND = 'npm run resume:pdf';
const PAGE_HTML =
  '<html><head><title>Jeff Lagarde</title></head><body><main><h1>Jeff Lagarde</h1><p>Full stack engineer</p></main><footer>© 2026</footer></body></html>';
const PDF = 'the PDF';

const agreeingFiles = (): Readonly<Record<string, string>> => ({
  [RESUME_HTML]: PAGE_HTML,
  [RESUME_PDF]: PDF,
  [RESUME_STAMP]: stampJson({
    text: pageText(PAGE_HTML),
    pdf: sha256(new TextEncoder().encode(PDF)),
  }),
});

const rootWith = (changes: Readonly<Record<string, string>> = {}): string =>
  folderWith(FOLDER_PREFIX, { ...agreeingFiles(), ...changes });

const runIn = (root: string) =>
  spawnSync(process.execPath, [SCRIPT], { cwd: root, encoding: 'utf8' });

describe('check-resume-pdf: the files agree (R-12, I-01)', () => {
  it('passes when the text of the page and the hash of the PDF are the ones the stamp records', () => {
    expect(checkResumePdf(rootWith())).toEqual([]);
  });

  it('passes when the footer, the year and the markup change, and the text does not', () => {
    const remarked = PAGE_HTML.replace('© 2026', '© 2027').replace(
      '<h1>',
      '<h1 class="text-title">',
    );
    expect(checkResumePdf(rootWith({ [RESUME_HTML]: remarked }))).toEqual([]);
  });

  it('exits 0 and prints the agreement', () => {
    const run = runIn(rootWith());
    expect(run.status).toBe(ExitCode.Success);
    expect(run.stdout).toContain(RESUME_STAMP);
  });
});

describe('check-resume-pdf: a stale PDF (R-12, I-01)', () => {
  it('fails on a changed word of the page, and gives the first word that is different', () => {
    const changed = PAGE_HTML.replace('Full stack', 'Front end');
    expect(checkResumePdf(rootWith({ [RESUME_HTML]: changed }))).toEqual([
      textChanged('Front', 'Full'),
    ]);
    expect(textChanged('Front', 'Full')).toContain(MAKE_COMMAND);
  });

  it('fails on a PDF that is not the one the stamp records, and names the PDF', () => {
    expect(
      checkResumePdf(rootWith({ [RESUME_PDF]: 'a PDF changed by hand' })),
    ).toEqual([PDF_CHANGED]);
    expect(PDF_CHANGED).toContain(RESUME_PDF);
    expect(PDF_CHANGED).toContain(MAKE_COMMAND);
  });

  it('gives both problems when the text and the PDF are both stale', () => {
    expect(
      checkResumePdf(
        rootWith({
          [RESUME_HTML]: PAGE_HTML.replace('engineer', 'developer'),
          [RESUME_PDF]: 'another PDF',
        }),
      ),
    ).toEqual([textChanged('developer', 'engineer'), PDF_CHANGED]);
  });

  it('exits 1 with an error line of R-12 for each problem', () => {
    const run = runIn(rootWith({ [RESUME_PDF]: 'a PDF changed by hand' }));
    expect(run.status).toBe(ExitCode.Failure);
    expect(run.stdout.trim()).toBe(`::error title=${CHECK_ID}::${PDF_CHANGED}`);
  });
});

describe('check-resume-pdf: a missing or broken file (R-12)', () => {
  it.each([RESUME_HTML, RESUME_STAMP, RESUME_PDF])(
    'fails and names %s when it is missing',
    (path) => {
      const root = rootWith();
      rmSync(join(root, path));
      expect(checkResumePdf(root)).toEqual([missingFile(path)]);
      expect(missingFile(path)).toContain(path);
    },
  );

  it.each([
    ['not JSON', '{ text'],
    ['JSON with no pdf', '{ "text": "Jeff Lagarde" }'],
    ['JSON with a number for text', '{ "text": 1, "pdf": "a" }'],
    ['JSON that is a list', '[]'],
  ])('fails on a stamp that is %s, and names the stamp', (_name, json) => {
    const root = rootWith();
    writeFileSync(join(root, RESUME_STAMP), json);
    expect(checkResumePdf(root)).toEqual([MALFORMED_STAMP]);
    expect(MALFORMED_STAMP).toContain(RESUME_STAMP);
  });
});

describe('the comparison, from the three contents', () => {
  it('needs no file: the page, the stamp and the PDF are passed in', () => {
    const files = agreeingFiles();
    const pdf = new TextEncoder().encode(PDF);
    expect(
      compareResume(files[RESUME_HTML] ?? '', files[RESUME_STAMP] ?? '', pdf),
    ).toEqual([]);
    expect(
      compareResume(
        files[RESUME_HTML] ?? '',
        files[RESUME_STAMP] ?? '',
        new TextEncoder().encode('another PDF'),
      ),
    ).toEqual([PDF_CHANGED]);
  });
});

describe('the first word that is different', () => {
  it('is the word at the first position where the two texts differ', () => {
    expect(firstDifference('a b c d', 'a b x d')).toEqual({
      page: 'c',
      stamp: 'x',
    });
  });

  it('names the end of the text when one text is longer', () => {
    expect(firstDifference('a b', 'a b c')).toEqual({
      page: END_OF_TEXT,
      stamp: 'c',
    });
    expect(firstDifference('a b c', 'a b')).toEqual({
      page: 'c',
      stamp: END_OF_TEXT,
    });
  });

  it('is nothing when the texts are the same', () => {
    expect(firstDifference('a b', 'a b')).toBeUndefined();
  });
});
