import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { CONTENT_FOLDER } from './capture-limits.ts';
import { OUT_FOLDER } from './check-script-budget.ts';

export const RESUME_PDF_FILE = 'jeff-lagarde-resume.pdf';
export const RESUME_PAGE = '/resume';
export const PUBLIC_FOLDER = 'public';
export const RESUME_HTML = join(OUT_FOLDER, 'resume.html');
export const RESUME_PDF = join(PUBLIC_FOLDER, RESUME_PDF_FILE);
export const RESUME_STAMP = join(CONTENT_FOLDER, 'resume-pdf.json');
export const MAKE_COMMAND = 'npm run resume:pdf';

export interface ResumeStamp {
  readonly text: string;
  readonly pdf: string;
}

const TITLE = /<title\b[^>]*>([\s\S]*?)<\/title>/i;
const MAIN = /<main\b[^>]*>([\s\S]*?)<\/main>/i;
const ELEMENT_WITH_CONTENT =
  /<(script|style|template)\b[^>]*>[\s\S]*?<\/\1\s*>/gi;
const COMMENT = /<!--[\s\S]*?-->/g;
const TAG = /<[^>]+>/g;
const ENTITY = /&(#x[0-9a-f]+|#\d+|[a-z]+);/gi;
const WHITESPACE_RUN = /\s+/g;
const HEX_PREFIX = '#x';
const DECIMAL_PREFIX = '#';
const HEX_RADIX = 16;
const DECIMAL_RADIX = 10;
export const WORD_SEPARATOR = ' ';
const HASH_ALGORITHM = 'sha256';
const HASH_ENCODING = 'hex';
const JSON_INDENT = 2;

const NAMED_ENTITIES: Readonly<Record<string, string>> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: WORD_SEPARATOR,
};

const codePointOf = (reference: string): number | undefined => {
  const lower = reference.toLowerCase();
  if (lower.startsWith(HEX_PREFIX))
    return parseInt(lower.slice(HEX_PREFIX.length), HEX_RADIX);
  if (lower.startsWith(DECIMAL_PREFIX))
    return parseInt(lower.slice(DECIMAL_PREFIX.length), DECIMAL_RADIX);
  return undefined;
};

const decodeEntity = (entity: string, reference: string): string => {
  const codePoint = codePointOf(reference);
  if (codePoint !== undefined) return String.fromCodePoint(codePoint);
  return NAMED_ENTITIES[reference.toLowerCase()] ?? entity;
};

const textOf = (markup: string): string =>
  markup
    .replace(ELEMENT_WITH_CONTENT, WORD_SEPARATOR)
    .replace(COMMENT, '')
    .replace(TAG, WORD_SEPARATOR)
    .replace(ENTITY, decodeEntity);

export const pageText = (html: string): string =>
  [TITLE.exec(html)?.[1] ?? '', MAIN.exec(html)?.[1] ?? '']
    .map(textOf)
    .join(WORD_SEPARATOR)
    .replace(WHITESPACE_RUN, WORD_SEPARATOR)
    .trim();

export const sha256 = (content: Uint8Array): string =>
  createHash(HASH_ALGORITHM).update(content).digest(HASH_ENCODING);

export const stampJson = (stamp: ResumeStamp): string =>
  `${JSON.stringify(stamp, null, JSON_INDENT)}\n`;
