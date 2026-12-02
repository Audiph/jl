import { execFileSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';
import { basename } from 'node:path';
import { ExitCode } from './exit-code.ts';

export const FileKind = {
  Yaml: 'yaml',
  Shell: 'shell',
  Dockerfile: 'dockerfile',
  Caddyfile: 'caddyfile',
  PrismaSchema: 'prisma schema',
  LineList: 'line list',
  Css: 'css',
} as const;
export type FileKind = (typeof FileKind)[keyof typeof FileKind];

export const ErrorMessage = {
  NoFilesOfAKind: 'No YAML, shell, Dockerfile, CSS or ignore file was found.',
} as const;
export type ErrorMessage = (typeof ErrorMessage)[keyof typeof ErrorMessage];

const Quote = { None: 'none', Single: 'single', Double: 'double' } as const;
type Quote = (typeof Quote)[keyof typeof Quote];

const CommentMarker = { Hash: '#', Slashes: '//', SlashStar: '/*' } as const;
type CommentMarker = (typeof CommentMarker)[keyof typeof CommentMarker];

const QuoteCharacter = { Single: "'", Double: '"' } as const;

const QUOTE_OF_CHARACTER: Readonly<Record<string, Quote>> = {
  [QuoteCharacter.Single]: Quote.Single,
  [QuoteCharacter.Double]: Quote.Double,
};

const ESCAPE_CHARACTER = '\\';
const TRACKED_PATHS_COMMAND = [
  'ls-files',
  '--cached',
  '--others',
  '--exclude-standard',
  '-z',
];
const PATH_SEPARATOR = '\0';
const LINE_BREAK = '\n';
const ONLY_THE_FIRST_LINE = 1;
const GENERATED_PATHS = /^(generated|prisma\/migrations|node_modules)\//;
const HASHBANG = /^#!\s*\//;
const SHELL_HASHBANG = /^#!.*\b(ba|da|z)?sh\b/;
const CLOUD_CONFIG = '#cloud-config';
const DOCKERFILE_DIRECTIVE = /^#\s*(syntax|escape|check)\s*=/;
const APT_DIRECTIVE = /^#clear\s/;
export const PINNED_ACTION_VERSION =
  /^\s*(-\s+)?uses:\s*\S+@[0-9a-f]{40}\s+# v\d[\w.-]*$/;
const WHITESPACE = /\s/;
const WORD_CHARACTER = /\w/;
const SHELL_OPERATORS = ';&|()';
const BLOCK_SCALAR_START = /\|[+-]?\s*$/;
const SHELL_LIKE_KINDS: ReadonlyArray<FileKind> = [
  FileKind.Shell,
  FileKind.Yaml,
  FileKind.Dockerfile,
];
const FIRST_LINE = 1;

export interface Comment {
  readonly line: number;
  readonly text: string;
}

export interface FileReport {
  readonly path: string;
  readonly comments: ReadonlyArray<Comment>;
  readonly unclosedQuoteAt: number | undefined;
}

interface LineScan {
  readonly quote: Quote;
  readonly escaped: boolean;
  readonly commentAt: number | undefined;
}

interface FileScan {
  readonly quote: Quote;
  readonly quoteOpenedAt: number | undefined;
  readonly comments: ReadonlyArray<Comment>;
}

export const kindOf = (
  path: string,
  firstLine: string,
): FileKind | undefined => {
  const name = basename(path);
  if (/\.ya?ml$/.test(name)) return FileKind.Yaml;
  if (name === 'Dockerfile' || /(^Dockerfile\.|\.Dockerfile$)/.test(name))
    return FileKind.Dockerfile;
  if (name === 'Caddyfile') return FileKind.Caddyfile;
  if (name.endsWith('.prisma')) return FileKind.PrismaSchema;
  if (name.endsWith('.css')) return FileKind.Css;
  if (/^\.[\w-]*ignore[\w-]*$/.test(name) || /^\.(npm|nvm)rc$/.test(name))
    return FileKind.LineList;
  if (
    name.endsWith('.sh') ||
    path.startsWith('.husky/') ||
    SHELL_HASHBANG.test(firstLine)
  )
    return FileKind.Shell;
  return undefined;
};

const MARKER_OF_KIND: Readonly<Partial<Record<FileKind, CommentMarker>>> = {
  [FileKind.PrismaSchema]: CommentMarker.Slashes,
  [FileKind.Css]: CommentMarker.SlashStar,
};

const markerOf = (kind: FileKind): CommentMarker =>
  MARKER_OF_KIND[kind] ?? CommentMarker.Hash;

const startsToken = (line: string, index: number, kind: FileKind): boolean => {
  const before = line.charAt(index - 1);
  return (
    kind === FileKind.Css ||
    index === 0 ||
    WHITESPACE.test(before) ||
    (SHELL_LIKE_KINDS.includes(kind) && SHELL_OPERATORS.includes(before))
  );
};

const isApostropheInAWord = (
  line: string,
  index: number,
  kind: FileKind,
): boolean =>
  kind !== FileKind.Shell &&
  line.charAt(index) === QuoteCharacter.Single &&
  WORD_CHARACTER.test(line.charAt(index - 1)) &&
  WORD_CHARACTER.test(line.charAt(index + 1));

const escapesIn = (quote: Quote, kind: FileKind): boolean =>
  quote !== Quote.Single || kind === FileKind.Css;

const scanCharacter = (
  scan: LineScan,
  character: string,
  index: number,
  line: string,
  kind: FileKind,
): LineScan => {
  if (scan.commentAt !== undefined) return scan;
  if (scan.escaped) return { ...scan, escaped: false };
  if (character === ESCAPE_CHARACTER && escapesIn(scan.quote, kind))
    return { ...scan, escaped: true };
  if (scan.quote === Quote.Single)
    return character === QuoteCharacter.Single
      ? { ...scan, quote: Quote.None }
      : scan;
  if (scan.quote === Quote.Double)
    return character === QuoteCharacter.Double
      ? { ...scan, quote: Quote.None }
      : scan;
  if (line.startsWith(markerOf(kind), index) && startsToken(line, index, kind))
    return { ...scan, commentAt: index };
  if (isApostropheInAWord(line, index, kind)) return scan;
  return { ...scan, quote: QUOTE_OF_CHARACTER[character] ?? Quote.None };
};

// shortcut: quotes are tracked one character at a time, so a heredoc or a quote nested in $(...) can hide a comment; use a shell tokenizer when a script has either
const scanLine = (line: string, quote: Quote, kind: FileKind): LineScan =>
  Array.from(line).reduce<LineScan>(
    (scan, character, index) =>
      scanCharacter(scan, character, index, line, kind),
    { quote, escaped: false, commentAt: undefined },
  );

const startsAScript = (
  kind: FileKind,
  comment: Comment,
  lines: ReadonlyArray<string>,
): boolean =>
  HASHBANG.test(comment.text) &&
  (comment.line === FIRST_LINE ||
    (kind === FileKind.Yaml &&
      BLOCK_SCALAR_START.test(lines[comment.line - FIRST_LINE - 1] ?? '')));

const isDockerfileDirective = (
  comment: Comment,
  lines: ReadonlyArray<string>,
): boolean =>
  DOCKERFILE_DIRECTIVE.test(comment.text) &&
  lines
    .slice(0, comment.line - FIRST_LINE)
    .every((line) => line.trim() === '' || DOCKERFILE_DIRECTIVE.test(line));

const isAllowed = (
  kind: FileKind,
  comment: Comment,
  lines: ReadonlyArray<string>,
): boolean =>
  startsAScript(kind, comment, lines) ||
  (kind === FileKind.Dockerfile && isDockerfileDirective(comment, lines)) ||
  (kind === FileKind.Yaml &&
    ((comment.line === FIRST_LINE && comment.text === CLOUD_CONFIG) ||
      APT_DIRECTIVE.test(comment.text) ||
      PINNED_ACTION_VERSION.test(lines[comment.line - FIRST_LINE] ?? '')));

const lineListComments = (
  lines: ReadonlyArray<string>,
): ReadonlyArray<Comment> =>
  lines.flatMap((line, index) =>
    line.trimStart().startsWith(CommentMarker.Hash)
      ? [{ line: index + FIRST_LINE, text: line.trim() }]
      : [],
  );

const quotedFileScan = (
  kind: FileKind,
  lines: ReadonlyArray<string>,
): FileScan =>
  lines.reduce<FileScan>(
    (state, line, index) => {
      const marker = markerOf(kind);
      const scan = scanLine(line, state.quote, kind);
      const lineNumber = index + FIRST_LINE;
      const commentAt =
        scan.commentAt ??
        (line.trimStart().startsWith(marker)
          ? line.indexOf(marker)
          : undefined);
      const found: ReadonlyArray<Comment> =
        commentAt === undefined
          ? []
          : [{ line: lineNumber, text: line.slice(commentAt).trimEnd() }];
      return {
        quote: scan.quote,
        quoteOpenedAt:
          scan.quote === Quote.None
            ? undefined
            : (state.quoteOpenedAt ?? lineNumber),
        comments: state.comments.concat(
          found.filter((comment) => !isAllowed(kind, comment, lines)),
        ),
      };
    },
    { quote: Quote.None, quoteOpenedAt: undefined, comments: [] },
  );

export const findComments = (
  kind: FileKind,
  text: string,
): Omit<FileReport, 'path'> => {
  const lines = text.split(LINE_BREAK);
  if (kind === FileKind.LineList)
    return { comments: lineListComments(lines), unclosedQuoteAt: undefined };
  const scan = quotedFileScan(kind, lines);
  return { comments: scan.comments, unclosedQuoteAt: scan.quoteOpenedAt };
};

export const checkFiles = (
  paths: ReadonlyArray<string>,
  read: (path: string) => string,
): ReadonlyArray<FileReport> =>
  paths
    .filter((path) => !GENERATED_PATHS.test(path))
    .flatMap((path) => {
      const text = read(path);
      const kind = kindOf(
        path,
        text.split(LINE_BREAK, ONLY_THE_FIRST_LINE)[0] ?? '',
      );
      return kind === undefined ? [] : [{ path, ...findComments(kind, text) }];
    });

export const problemLines = (
  reports: ReadonlyArray<FileReport>,
): ReadonlyArray<string> =>
  reports.flatMap((report) =>
    report.comments
      .map((comment) => `${report.path}:${comment.line}: ${comment.text}`)
      .concat(
        report.unclosedQuoteAt === undefined
          ? []
          : [
              `${report.path}:${report.unclosedQuoteAt}: a quote opens here and never closes, so the rest of the file cannot be checked`,
            ],
      ),
  );

export const regularFiles = (
  paths: ReadonlyArray<string>,
): ReadonlyArray<string> =>
  paths.filter((path) => statSync(path, { throwIfNoEntry: false })?.isFile());

const trackedPaths = (): ReadonlyArray<string> =>
  regularFiles(
    execFileSync('git', TRACKED_PATHS_COMMAND, { encoding: 'utf8' })
      .split(PATH_SEPARATOR)
      .filter((path) => path !== ''),
  );

const main = (): ExitCode => {
  const reports = checkFiles(trackedPaths(), (path) =>
    readFileSync(path, 'utf8'),
  );
  const problems = problemLines(reports);
  problems.forEach((problem) => console.error(problem));
  if (reports.length === 0) {
    console.error(ErrorMessage.NoFilesOfAKind);
    return ExitCode.Failure;
  }
  console.log(
    `${reports.length} files checked for comments, ${problems.length} problems.`,
  );
  return problems.length === 0 ? ExitCode.Success : ExitCode.Failure;
};

if (import.meta.main) process.exit(main());
