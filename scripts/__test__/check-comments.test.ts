import { spawnSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ErrorMessage,
  FileKind,
  checkFiles,
  findComments,
  kindOf,
  problemLines,
  regularFiles,
} from '../check-comments.ts';
import { ExitCode } from '../exit-code.ts';
import {
  folderWith,
  OUTSIDE_GIT,
  shaOf,
  withoutGitVariables,
} from './helpers/files.ts';

const SHA = shaOf('a');
const SCRIPT = resolve('scripts/check-comments.ts');

const runIn = (dir: string) =>
  spawnSync(process.execPath, [SCRIPT], {
    cwd: dir,
    encoding: 'utf8',
    env: OUTSIDE_GIT,
  });

const repositoryWith = (files: Readonly<Record<string, string>>): string => {
  const dir = folderWith('jl-comments-', files);
  spawnSync('git', ['init', '-q'], { cwd: dir, env: OUTSIDE_GIT });
  return dir;
};
const SECOND_LINE = 2;
const THIRD_LINE = 3;
const FOURTH_LINE = 4;

const commentsOf = (kind: FileKind, text: string) =>
  findComments(kind, text).comments;

describe('kindOf: which files the comment check reads', () => {
  it.each([
    ['.github/workflows/ci.yml', '', FileKind.Yaml],
    ['ops/cloud-init.yaml', '#cloud-config', FileKind.Yaml],
    ['ops/deploy.sh', '#!/usr/bin/env bash', FileKind.Shell],
    [
      'ops/__test__/deploy-sh/fake-docker',
      '#!/usr/bin/env bash',
      FileKind.Shell,
    ],
    ['.husky/pre-commit', 'npx lint-staged', FileKind.Shell],
    ['Dockerfile', '# syntax=docker/dockerfile:1', FileKind.Dockerfile],
    ['ops/__test__/check-cert/Dockerfile', 'FROM debian', FileKind.Dockerfile],
    ['ops/Caddyfile', 'api.ravelbot.com {', FileKind.Caddyfile],
    ['prisma/schema.prisma', 'datasource db {', FileKind.PrismaSchema],
    ['.gitignore', 'node_modules/', FileKind.LineList],
    ['.dockerignore', '*', FileKind.LineList],
    ['.prettierignore', 'generated/', FileKind.LineList],
    ['.git-blame-ignore-revs', SHA, FileKind.LineList],
    ['.npmrc', 'engine-strict=true', FileKind.LineList],
    ['.nvmrc', '24.22.3', FileKind.LineList],
    ['src/app/globals.css', "@import 'tailwindcss';", FileKind.Css],
  ])('%s is read as %s', (path, firstLine, kind) => {
    expect(kindOf(path, firstLine)).toBe(kind);
  });

  it.each([
    ['src/index.ts', 'import x'],
    ['README.md', '# ravel'],
    ['package.json', '{'],
    ['prisma/migrations/1/migration.sql', '-- CreateTable'],
  ])('%s is left to another tool', (path, firstLine) => {
    expect(kindOf(path, firstLine)).toBeUndefined();
  });
});

describe('findComments: a comment a person wrote is reported', () => {
  it('reports a comment on its own line and one after code, with the line', () => {
    expect(
      commentsOf(FileKind.Shell, 'set -e\n# why\nlog "x" # after\n'),
    ).toEqual([
      { line: SECOND_LINE, text: '# why' },
      { line: THIRD_LINE, text: '# after' },
    ]);
  });

  it('reports a shell comment inside a block of a workflow', () => {
    const yaml = 'steps:\n  - run: |\n      # As root\n      echo ok\n';
    expect(commentsOf(FileKind.Yaml, yaml)).toEqual([
      { line: THIRD_LINE, text: '# As root' },
    ]);
  });

  it('reports a comment in a Dockerfile, a Caddyfile and an ignore file', () => {
    expect(
      commentsOf(FileKind.Dockerfile, 'FROM a\n# I-08\nUSER node'),
    ).toEqual([{ line: SECOND_LINE, text: '# I-08' }]);
    expect(
      commentsOf(FileKind.Caddyfile, '# One site\nexample.com {\n}'),
    ).toEqual([{ line: 1, text: '# One site' }]);
    expect(commentsOf(FileKind.LineList, '*\n# I-03\n**/.env')).toEqual([
      { line: SECOND_LINE, text: '# I-03' },
    ]);
  });

  it('reports a // comment in a Prisma schema, and not a // inside a string', () => {
    const schema =
      '// One row\nmodel A {\n  url String @default("http://x")\n}';
    expect(commentsOf(FileKind.PrismaSchema, schema)).toEqual([
      { line: 1, text: '// One row' },
    ]);
  });

  it('reports a /* comment in CSS: on its own line, after a rule with no space, and over three lines at its first line', () => {
    expect(
      commentsOf(
        FileKind.Css,
        "@import 'tailwindcss';\n/* the tokens */\na{color:red}/* x */\n/*\n  why\n*/",
      ),
    ).toEqual([
      { line: SECOND_LINE, text: '/* the tokens */' },
      { line: THIRD_LINE, text: '/* x */' },
      { line: FOURTH_LINE, text: '/*' },
    ]);
  });

  it('reports a line that starts with # inside an open quote', () => {
    expect(commentsOf(FileKind.Shell, "jq '\n# hidden\n.a'")).toEqual([
      { line: SECOND_LINE, text: '# hidden' },
    ]);
  });
});

describe('findComments: a comment cannot hide', () => {
  it('behind a backslash in single quotes of a shell script, which escapes nothing there', () => {
    expect(commentsOf(FileKind.Shell, "echo 'a\\' # note")).toEqual([
      { line: 1, text: '# note' },
    ]);
  });

  it('behind an apostrophe in a word of a YAML file', () => {
    expect(
      commentsOf(
        FileKind.Yaml,
        "name: Jeff's key # hidden one\nrun: echo it's\n",
      ),
    ).toEqual([{ line: 1, text: '# hidden one' }]);
    expect(
      findComments(FileKind.Yaml, "name: the server's key\n").unclosedQuoteAt,
    ).toBeUndefined();
  });

  it.each([';', '&&', '|', '(', ')'])(
    'right after %s in a script, with no space',
    (operator) => {
      expect(commentsOf(FileKind.Shell, `echo a${operator}# hidden`)).toEqual([
        { line: 1, text: '# hidden' },
      ]);
    },
  );

  it('as a #! line that is not the first line of a script', () => {
    expect(
      commentsOf(FileKind.Shell, '#!/bin/sh\necho a\n#!/ a note really\n'),
    ).toEqual([{ line: THIRD_LINE, text: '#!/ a note really' }]);
    expect(
      commentsOf(FileKind.Yaml, 'run: |\n  echo a\n  #!/ a note really\n'),
    ).toEqual([{ line: THIRD_LINE, text: '#!/ a note really' }]);
  });

  it('as a parser directive after the first instruction of a Dockerfile', () => {
    expect(
      commentsOf(FileKind.Dockerfile, 'FROM a\n# check=this is a note\n'),
    ).toEqual([{ line: SECOND_LINE, text: '# check=this is a note' }]);
    expect(
      commentsOf(
        FileKind.Dockerfile,
        '# syntax=docker/dockerfile:1\n# escape=`\n\nFROM a\n',
      ),
    ).toEqual([]);
  });
});

describe('findComments: text that is not a comment passes', () => {
  it.each([
    ['a # in double quotes', 'echo "a # b"'],
    ['a # in single quotes', "echo 'a # b'"],
    [
      'a # in a string over two lines',
      'jq -r \'select(.a)\n | "x # y"\' <<<"$a"',
    ],
    ['a parameter expansion', 'echo "${1#prefix}" ${#list[@]} $#'],
    ['a # with no space before it', 'curl https://example.com/page#part'],
    ['an escaped #', 'echo \\# not a comment'],
    [
      'an apostrophe inside double quotes',
      'log "must be \'deploy\'" && echo ok',
    ],
  ])('%s', (_name, text) => {
    expect(findComments(FileKind.Shell, text)).toEqual({
      comments: [],
      unclosedQuoteAt: undefined,
    });
  });
});

describe('findComments: a /* in a CSS string passes', () => {
  it.each([
    ['in single quotes', "a::before { content: '/*'; }"],
    ['in double quotes', '@import "a/*b.css";'],
    ['in a quoted url()', 'a { background: url("x/*.png"); }'],
    ['after an escaped quote', "a::before { content: 'it\\'s /* here'; }"],
  ])('%s', (_name, text) => {
    expect(findComments(FileKind.Css, text)).toEqual({
      comments: [],
      unclosedQuoteAt: undefined,
    });
  });

  it('does not take // for a comment in CSS', () => {
    expect(commentsOf(FileKind.Css, 'a { background: url(//x.png); }')).toEqual(
      [],
    );
  });
});

describe('findComments: the four kinds of # text that stay', () => {
  it('lets the #! line of a script through, also inside cloud-init', () => {
    expect(commentsOf(FileKind.Shell, '#!/usr/bin/env bash\nset -e')).toEqual(
      [],
    );
    expect(
      commentsOf(FileKind.Yaml, 'content: |\n  #!/usr/bin/env bash\n  set -e'),
    ).toEqual([]);
  });

  it('does not take a note that starts with #! for a #! line', () => {
    expect(commentsOf(FileKind.Shell, '#! remember this')).toEqual([
      { line: 1, text: '#! remember this' },
    ]);
  });

  it('lets a parser directive through, in a Dockerfile only', () => {
    const directive = '# syntax=docker/dockerfile:1';
    expect(commentsOf(FileKind.Dockerfile, `${directive}\nFROM a`)).toEqual([]);
    expect(commentsOf(FileKind.Shell, directive)).toEqual([
      { line: 1, text: directive },
    ]);
  });

  it('lets the #clear directive of apt through, in YAML only', () => {
    const directive = '#clear Unattended-Upgrade::Origins-Pattern;';
    expect(commentsOf(FileKind.Yaml, `content: |\n  ${directive}`)).toEqual([]);
    expect(commentsOf(FileKind.Shell, directive)).toEqual([
      { line: 1, text: directive },
    ]);
  });

  it('lets #cloud-config through on the first line only', () => {
    expect(commentsOf(FileKind.Yaml, '#cloud-config\nusers: []')).toEqual([]);
    expect(commentsOf(FileKind.Yaml, 'users: []\n#cloud-config')).toEqual([
      { line: SECOND_LINE, text: '#cloud-config' },
    ]);
  });

  it('lets the version after a SHA pin through, as Dependabot writes it', () => {
    expect(
      commentsOf(
        FileKind.Yaml,
        `steps:\n  - uses: actions/checkout@${SHA} # v7.0.1\n    uses: a/b@${SHA} # v7`,
      ),
    ).toEqual([]);
  });

  it.each([
    ['other text after a pin', `- uses: actions/checkout@${SHA} # pinned`],
    [
      'a version after a tag, not a SHA',
      '- uses: actions/checkout@v7 # v7.0.1',
    ],
    ['a version on another line', 'node-version: 24.22.3 # v24'],
  ])('reports %s', (_name, line) => {
    expect(commentsOf(FileKind.Yaml, line)).toHaveLength(1);
  });
});

describe('a file the check cannot read to its end is a problem', () => {
  it('reports the line where a quote opens and never closes', () => {
    const report = findComments(
      FileKind.Yaml,
      "a: 1\nname: 'never closed\nb: 2",
    );
    expect(report.unclosedQuoteAt).toBe(SECOND_LINE);
    expect(problemLines([{ path: 'x.yml', ...report }])).toEqual([
      'x.yml:2: a quote opens here and never closes, so the rest of the file cannot be checked',
    ]);
  });
});

describe('checkFiles and problemLines', () => {
  const files: Readonly<Record<string, string>> = {
    'ops/a.sh': '#!/usr/bin/env bash\n# note\n',
    'src/a.ts': '// left to ESLint\n',
    'generated/prisma/x.yml': '# generated\n',
    'prisma/migrations/migration_lock.yaml': '# generated\n',
    '.gitignore': 'dist/\n',
    'src/app/globals.css': '/* note */\n',
  };
  const reports = checkFiles(Object.keys(files), (path) => files[path] ?? '');

  it('reads the files of the seven kinds, and no generated folder', () => {
    expect(reports.map((report) => report.path)).toEqual([
      'ops/a.sh',
      '.gitignore',
      'src/app/globals.css',
    ]);
  });

  it('gives one line for each comment, with the file and the line', () => {
    expect(problemLines(reports)).toEqual([
      'ops/a.sh:2: # note',
      'src/app/globals.css:1: /* note */',
    ]);
  });
});

describe('regularFiles: what the check opens of the paths that git lists', () => {
  it('keeps a file, and drops a folder and a path that is gone', () => {
    expect(
      regularFiles([
        'scripts',
        'scripts/check-comments.ts',
        'scripts/__test__',
        'scripts/gone.ts',
      ]),
    ).toEqual(['scripts/check-comments.ts']);
  });
});

describe('node scripts/check-comments.ts', () => {
  it('reads the files of this repository and prints how many', () => {
    const run = spawnSync(process.execPath, ['scripts/check-comments.ts'], {
      encoding: 'utf8',
    });
    expect(run.stdout).toMatch(
      /^[1-9]\d* files checked for comments, \d+ problems\.$/m,
    );
    expect(run.stderr).not.toContain('never closes');
    expect(run.status, run.stderr).toBe(ExitCode.Success);
  });
});

describe('the exit status of the script', () => {
  it('fails on a comment in a YAML file, and names the line', () => {
    const run = runIn(repositoryWith({ 'a.yml': 'a: 1 # note\n' }));
    expect(run.status).toBe(ExitCode.Failure);
    expect(run.stderr).toContain('a.yml:1: # note');
  });

  it('fails on a comment in a CSS file, and names the line', () => {
    const run = runIn(
      repositoryWith({ 'src/app/globals.css': "@import 'a';\n/* note */\n" }),
    );
    expect(run.status).toBe(ExitCode.Failure);
    expect(run.stderr).toContain('src/app/globals.css:2: /* note */');
  });

  it('fails on a comment in a file whose name git would quote', () => {
    const run = runIn(
      repositoryWith({ '.github/workflows/déploiement.yml': '# note\n' }),
    );
    expect(run.status).toBe(ExitCode.Failure);
    expect(run.stderr).toContain('.github/workflows/déploiement.yml:1: # note');
  });

  it('fails when the repository has no file of the kinds it reads', () => {
    const run = runIn(repositoryWith({ 'README.md': '# a\n' }));
    expect(run.status).toBe(ExitCode.Failure);
    expect(run.stderr).toContain(ErrorMessage.NoFilesOfAKind);
  });

  it('passes a repository with no comment', () => {
    expect(runIn(repositoryWith({ 'a.yml': 'a: 1\n' })).status).toBe(
      ExitCode.Success,
    );
  });
});

describe('a temporary repository of these tests', () => {
  it('clears the variables that a Git hook sets', () => {
    expect(
      withoutGitVariables({
        GIT_DIR: '/a/.git/worktrees/b',
        GIT_INDEX_FILE: 'index',
        PATH: '/bin',
      }),
    ).toStrictEqual({
      GIT_DIR: undefined,
      GIT_INDEX_FILE: undefined,
      PATH: '/bin',
    });
  });

  it('is a repository of its own, so its git init leaves this one as it is', () => {
    const dir = repositoryWith({});
    const run = spawnSync('git', ['rev-parse', '--absolute-git-dir'], {
      cwd: dir,
      encoding: 'utf8',
      env: OUTSIDE_GIT,
    });
    expect(run.stdout.trim()).toBe(join(dir, '.git'));
  });
});
