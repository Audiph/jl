export enum Directive {
  DefaultSrc = 'default-src',
  ObjectSrc = 'object-src',
  BaseUri = 'base-uri',
  FrameAncestors = 'frame-ancestors',
  ScriptSrc = 'script-src',
  ScriptSrcElem = 'script-src-elem',
  ScriptSrcAttr = 'script-src-attr',
  WorkerSrc = 'worker-src',
  ChildSrc = 'child-src',
}

export enum PolicySource {
  Self = "'self'",
  None = "'none'",
  UnsafeEval = "'unsafe-eval'",
  UnsafeInline = "'unsafe-inline'",
}

export interface RequiredDirective {
  readonly directive: Directive;
  readonly source: PolicySource;
}

interface PolicyDirective {
  readonly name: string;
  readonly sources: ReadonlyArray<string>;
}

export const WILDCARD = '*';
const DIRECTIVE_SEPARATOR = ';';
const SOURCE_SEPARATOR = /\s+/;
const SCHEME_SOURCE = /^[a-z][a-z0-9+.-]*:$/;

export const REQUIRED_DIRECTIVES: ReadonlyArray<RequiredDirective> = [
  { directive: Directive.DefaultSrc, source: PolicySource.Self },
  { directive: Directive.ObjectSrc, source: PolicySource.None },
  { directive: Directive.BaseUri, source: PolicySource.Self },
  { directive: Directive.FrameAncestors, source: PolicySource.None },
];

export const SCRIPT_LOADING_DIRECTIVES: ReadonlyArray<Directive> = [
  Directive.ScriptSrc,
  Directive.ScriptSrcElem,
  Directive.ScriptSrcAttr,
  Directive.WorkerSrc,
  Directive.ChildSrc,
];

export const directiveMismatch = (
  directive: Directive,
  source: PolicySource,
  found: ReadonlyArray<string>,
): string =>
  `${directive} must appear once, as ${source}, found: ${found.join(', ')}`;

export const forbiddenSource = (directive: string, source: string): string =>
  `${directive} must not allow ${source}`;

const directivesOf = (policy: string): ReadonlyArray<PolicyDirective> =>
  policy
    .split(DIRECTIVE_SEPARATOR)
    .map((part) => part.trim().toLowerCase())
    .filter((part) => part !== '')
    .map((part) => {
      const [name = '', ...sources] = part.split(SOURCE_SEPARATOR);
      return { name, sources };
    });

const loadsScript = (name: string): boolean =>
  SCRIPT_LOADING_DIRECTIVES.some((directive) => directive === name);

const isForbiddenIn =
  (name: string) =>
  (source: string): boolean =>
    source === PolicySource.UnsafeEval ||
    source.includes(WILDCARD) ||
    (loadsScript(name) && SCHEME_SOURCE.test(source));

export const policyProblems = (policy: string): ReadonlyArray<string> => {
  const directives = directivesOf(policy);
  const valuesOf = (name: Directive): ReadonlyArray<string> =>
    directives
      .filter((directive) => directive.name === name)
      .map((directive) => directive.sources.join(' '));
  return [
    ...REQUIRED_DIRECTIVES.flatMap(({ directive, source }) =>
      valuesOf(directive).join(DIRECTIVE_SEPARATOR) === source
        ? []
        : [directiveMismatch(directive, source, valuesOf(directive))],
    ),
    ...directives.flatMap((directive) =>
      directive.sources
        .filter(isForbiddenIn(directive.name))
        .map((source) => forbiddenSource(directive.name, source)),
    ),
  ];
};
