import type { ReactNode } from 'react';

interface ColumnProps {
  readonly children: ReactNode;
}

export const Column = ({ children }: ColumnProps) => (
  <div className="mx-auto w-full max-w-column px-5 sm:px-6">{children}</div>
);
