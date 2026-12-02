import { NOT_FOUND } from './files.ts';

const CHARACTERS_SHOWN = 40;

const withoutComment = (line: string): string => line.replace(/\s+#.*$/, '');

export const blockLines = (
  lines: ReadonlyArray<string>,
  at: number,
): ReadonlyArray<string> => {
  const rest = lines.slice(at + 1);
  const end = rest.findIndex((line) => line.trim() !== '' && !/^\s/.test(line));
  return end === NOT_FOUND ? rest : rest.slice(0, end);
};

const permissionsBlock = (
  lines: ReadonlyArray<string>,
  at: number,
): ReadonlyArray<string> =>
  blockLines(lines, at)
    .filter((line) => line.trim() !== '' && !line.trim().startsWith('#'))
    .map((line) => withoutComment(line).trim());

const topLevelProblems = (
  lines: ReadonlyArray<string>,
  at: number,
): ReadonlyArray<string> => {
  const block = permissionsBlock(lines, at);
  return [
    ...(withoutComment(lines[at] ?? '').trim() === 'permissions:'
      ? []
      : [`permissions must be a block: ${lines[at]}`]),
    ...(block.join('\n') === 'contents: read'
      ? []
      : [
          `permissions must be exactly contents: read, found: ${block.join(', ')}`,
        ]),
  ];
};

export const workflowProblems = (
  yaml: string,
  allowedSecrets: ReadonlyArray<string>,
): ReadonlyArray<string> => {
  const lines = yaml.split('\n');
  const topLevel = lines.flatMap((line, index) =>
    /^permissions\s*:/.test(line) ? [index] : [],
  );
  const isAllowed = (at: number): boolean =>
    allowedSecrets.some(
      (secret) =>
        yaml.startsWith(secret, at) &&
        !/\w/.test(yaml.charAt(at + secret.length)),
    );
  return [
    ...(topLevel.length === 1
      ? []
      : [
          `one top-level permissions block is needed, found ${topLevel.length}`,
        ]),
    ...topLevel.flatMap((at) => topLevelProblems(lines, at)),
    ...lines.flatMap((line, index) =>
      /^\s+permissions\s*:/.test(line)
        ? [`line ${index + 1}: a permissions block in a job`]
        : [],
    ),
    ...Array.from(yaml.matchAll(/secrets/gi)).flatMap((match) =>
      isAllowed(match.index)
        ? []
        : [
            `only ${allowedSecrets.join(', ')} may be read, found: ${yaml.slice(match.index, match.index + CHARACTERS_SHOWN).split('\n')[0]}`,
          ],
    ),
  ];
};
