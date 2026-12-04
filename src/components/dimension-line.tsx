import { countText, type EntryValue } from '../copy';
import { formatCount } from '../format';
import { COUNT_ATTRIBUTE, MotionClass } from '../motion/settings';

export enum LineElement {
  Paragraph = 'p',
  Span = 'span',
}

interface DimensionLineProps {
  readonly value: EntryValue;
  readonly element?: LineElement;
  readonly id?: string;
}

interface ValueProps {
  readonly value: EntryValue;
  readonly id?: string;
}

const Value = ({ value, id }: ValueProps) =>
  typeof value === 'string' ? (
    <span id={id} className="font-mono text-label uppercase tabular-nums">
      {value}
    </span>
  ) : (
    <span className="font-mono text-label uppercase tabular-nums">
      <span id={id} className="sr-only select-none">
        {countText(value)}
      </span>
      <span aria-hidden="true">
        <span
          className={`inline-block text-right ${MotionClass.Count}`}
          {...{ [COUNT_ATTRIBUTE]: value.count }}
        >
          {formatCount(value.count)}
        </span>
        {value.after}
      </span>
    </span>
  );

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
    <Value value={value} id={id} />
    <span aria-hidden="true" className="flex flex-1 items-center">
      <span className="h-px flex-1 bg-primary" />
      <span className="h-3 w-px bg-primary" />
    </span>
  </Outer>
);
