export enum LineElement {
  Paragraph = 'p',
  Span = 'span',
}

interface DimensionLineProps {
  readonly value: string;
  readonly element?: LineElement;
}

export const DimensionLine = ({
  value,
  element = LineElement.Paragraph,
}: DimensionLineProps) => {
  const parts = (
    <>
      <span aria-hidden="true" className="flex flex-1 items-center">
        <span className="h-3 w-px bg-primary" />
        <span className="h-px flex-1 bg-primary" />
      </span>
      <span className="font-mono text-label uppercase tabular-nums">
        {value}
      </span>
      <span aria-hidden="true" className="flex flex-1 items-center">
        <span className="h-px flex-1 bg-primary" />
        <span className="h-3 w-px bg-primary" />
      </span>
    </>
  );
  return element === LineElement.Span ? (
    <span className="flex items-center gap-3 text-primary">{parts}</span>
  ) : (
    <p className="flex items-center gap-3 text-primary">{parts}</p>
  );
};
