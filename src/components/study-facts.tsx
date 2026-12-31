import type { StudyFact } from '../copy';
import { TextLink } from './text-link';

interface StudyFactsProps {
  readonly facts: ReadonlyArray<StudyFact>;
}

export const StudyFacts = ({ facts }: StudyFactsProps) => (
  <dl className="mt-4">
    {facts.map(({ label, value, href }) => (
      <div key={label} className="flex py-1.5">
        <dt className="w-24 shrink-0 text-muted-foreground">{label}</dt>
        <dd className="min-w-0 flex-1 wrap-anywhere text-pretty text-foreground">
          {href === undefined ? (
            value
          ) : (
            <TextLink href={href}>{value}</TextLink>
          )}
        </dd>
      </div>
    ))}
  </dl>
);
