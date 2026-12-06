import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ExitCode } from './exit-code.ts';
import {
  MAKE_COMMAND,
  pageText,
  RESUME_HTML,
  RESUME_PDF,
  RESUME_STAMP,
  type ResumeStamp,
  sha256,
} from './resume-pdf.ts';

export const CHECK_ID = 'R-12';
export const END_OF_TEXT = 'the end of the text';
export const AGREES = `${RESUME_HTML} agrees with ${RESUME_STAMP}, and ${RESUME_PDF} is the PDF it records`;

const WORD_BREAK = ' ';
const FIX = `Run ${MAKE_COMMAND}, and commit ${RESUME_PDF} and ${RESUME_STAMP}.`;

export const missingFile = (path: string): string =>
  `${path} is missing. ${FIX}`;

export const textChanged = (pageWord: string, stampWord: string): string =>
  `The text of ${RESUME_HTML} is not the text the PDF was made from: the page has "${pageWord}" where the stamp has "${stampWord}". ${FIX}`;

export const PDF_CHANGED = `${RESUME_PDF} is not the PDF that ${RESUME_STAMP} records. ${FIX}`;

export const MALFORMED_STAMP = `${RESUME_STAMP} is not a stamp with the two texts text and pdf. ${FIX}`;

export interface WordDifference {
  readonly page: string;
  readonly stamp: string;
}

const isStamp = (value: unknown): value is ResumeStamp =>
  typeof value === 'object' &&
  value !== null &&
  'text' in value &&
  'pdf' in value &&
  typeof value.text === 'string' &&
  typeof value.pdf === 'string';

const parsedStamp = (json: string): ResumeStamp | undefined => {
  try {
    const parsed: unknown = JSON.parse(json);
    return isStamp(parsed) ? parsed : undefined;
  } catch {
    return undefined;
  }
};

const wordAt = (words: ReadonlyArray<string>, position: number): string =>
  words[position] ?? END_OF_TEXT;

export const firstDifference = (
  page: string,
  stamp: string,
): WordDifference | undefined => {
  if (page === stamp) return undefined;
  const pageWords = page.split(WORD_BREAK);
  const stampWords = stamp.split(WORD_BREAK);
  const position = Array.from(
    { length: Math.max(pageWords.length, stampWords.length) },
    (_value, index) => index,
  ).findIndex((index) => pageWords[index] !== stampWords[index]);
  return {
    page: wordAt(pageWords, position),
    stamp: wordAt(stampWords, position),
  };
};

export const checkResumePdf = (root: string): ReadonlyArray<string> => {
  const missing = [RESUME_HTML, RESUME_STAMP, RESUME_PDF].filter(
    (path) => !existsSync(join(root, path)),
  );
  if (missing.length > 0) return missing.map(missingFile);
  const stamp = parsedStamp(readFileSync(join(root, RESUME_STAMP), 'utf8'));
  if (stamp === undefined) return [MALFORMED_STAMP];
  const difference = firstDifference(
    pageText(readFileSync(join(root, RESUME_HTML), 'utf8')),
    stamp.text,
  );
  return [
    ...(difference === undefined
      ? []
      : [textChanged(difference.page, difference.stamp)]),
    ...(sha256(readFileSync(join(root, RESUME_PDF))) === stamp.pdf
      ? []
      : [PDF_CHANGED]),
  ];
};

const main = (): ExitCode => {
  const problems = checkResumePdf(process.cwd());
  problems.forEach((problem) =>
    console.log(`::error title=${CHECK_ID}::${problem}`),
  );
  if (problems.length > 0) return ExitCode.Failure;
  console.log(AGREES);
  return ExitCode.Success;
};

if (import.meta.main) process.exit(main());
