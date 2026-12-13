import { type EntryValue, valueText } from '../copy';

export enum LineElement {
  Paragraph = 'p',
  Span = 'span',
}

interface DimensionLineProps {
  readonly value: EntryValue;
  readonly element?: LineElement;
  readonly id?: string;
}

export const DimensionLine = ({
  value,
  element: Outer = LineElement.Paragraph,
  id,
}: DimensionLineProps) => (
  <Outer className="flex items-center gap-3 text-primary">
    <span aria-hidden="true" className="flex flex-1 items-center">
      <span className="h-3 w-px bg-primary" />
      <span className="h-px flex-1 bg-primary" />
    </span>
    <span id={id} className="font-mono text-label uppercase tabular-nums">
      {valueText(value)}
    </span>
    <span aria-hidden="true" className="flex flex-1 items-center">
      <span className="h-px flex-1 bg-primary" />
      <span className="h-3 w-px bg-primary" />
    </span>
  </Outer>
);
