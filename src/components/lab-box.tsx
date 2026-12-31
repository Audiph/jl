import type { ReactNode } from 'react';

interface LabBoxProps {
  readonly title: string;
  readonly line: string;
  readonly method: string;
  readonly children: ReactNode;
}

export const LabBox = ({ title, line, method, children }: LabBoxProps) => (
  <figure className="overflow-clip rounded-box border border-border">
    <div className="grid min-h-66 place-items-center bg-card px-4 py-7 sm:px-5">
      {children}
    </div>
    <figcaption className="flex flex-col border-t border-border bg-background px-4 py-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
      <div>
        <p className="font-medium text-foreground">{title}</p>
        <p className="text-pretty">{line}</p>
      </div>
      <p className="type-value">{method}</p>
    </figcaption>
  </figure>
);
