import type { ReactNode } from 'react';

export const PRESS =
  'group inline-flex duration-150 ease-out motion-safe:transition-transform motion-safe:active:scale-97';

export const PRESS_FACE =
  'min-h-11 items-center text-body transition-colors duration-150 ease-standard';

interface ButtonProps {
  readonly href: string;
  readonly children: ReactNode;
}

export const Button = ({ href, children }: ButtonProps) => (
  <a href={href} className={PRESS}>
    <span
      className={`inline-flex bg-primary px-6 text-primary-foreground group-hover:bg-primary-hover motion-reduce:group-active:bg-primary-hover ${PRESS_FACE}`}
    >
      {children}
    </span>
  </a>
);
