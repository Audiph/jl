import type { ReactNode } from 'react';

interface ContainerProps {
  readonly children: ReactNode;
}

export const Container = ({ children }: ContainerProps) => (
  <div className="mx-auto w-full max-w-page px-6 md:px-12">{children}</div>
);
