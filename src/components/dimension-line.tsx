import { type EntryValue, valueText } from '../copy';
import { LineClass } from '../motion/settings';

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
      <span
        className={`h-px flex-1 origin-left bg-primary ${LineClass.Rule}`}
      />
    </span>
    <span id={id} className="type-label">
      {valueText(value)}
    </span>
    <span aria-hidden="true" className="flex flex-1 items-center">
      <span
        className={`h-px flex-1 origin-right bg-primary ${LineClass.Rule}`}
      />
      <span className="h-3 w-px bg-primary" />
    </span>
  </Outer>
);
