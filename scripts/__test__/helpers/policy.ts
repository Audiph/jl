export enum Directive {
  DefaultSrc = 'default-src',
  ObjectSrc = 'object-src',
  BaseUri = 'base-uri',
  FrameAncestors = 'frame-ancestors',
}

export enum Source {
  Self = "'self'",
  None = "'none'",
  UnsafeEval = "'unsafe-eval'",
}

export interface RequiredDirective {
  readonly directive: Directive;
  readonly source: Source;
}

interface PolicyDirective {
  readonly name: string;
  readonly sources: ReadonlyArray<string>;
}

const WILDCARD = '*';
const DIRECTIVE_SEPARATOR = ';';
const SOURCE_SEPARATOR = /\s+/;

export const REQUIRED_DIRECTIVES: ReadonlyArray<RequiredDirective> = [
  { directive: Directive.DefaultSrc, source: Source.Self },
  { directive: Directive.ObjectSrc, source: Source.None },
  { directive: Directive.BaseUri, source: Source.Self },
  { directive: Directive.FrameAncestors, source: Source.None },
];

const directivesOf = (policy: string): ReadonlyArray<PolicyDirective> =>
  policy
    .split(DIRECTIVE_SEPARATOR)
    .map((part) => part.trim().toLowerCase())
    .filter((part) => part !== '')
    .map((part) => {
      const [name = '', ...sources] = part.split(SOURCE_SEPARATOR);
      return { name, sources };
    });

const isForbidden = (source: string): boolean =>
  source === Source.UnsafeEval || source.includes(WILDCARD);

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
        : [
            `${directive} must appear once, as ${source}, found: ${valuesOf(directive).join(', ')}`,
          ],
    ),
    ...directives.flatMap((directive) =>
      directive.sources
        .filter(isForbidden)
        .map((source) => `${directive.name} must not allow ${source}`),
    ),
  ];
};
