import type { ReactNode } from 'react';

interface ButtonProps {
  readonly href: string;
  readonly children: ReactNode;
}

export const Button = ({ href, children }: ButtonProps) => (
  <a
    href={href}
    className="group inline-flex duration-150 ease-out motion-safe:transition-transform motion-safe:active:scale-97"
  >
    <span className="inline-flex min-h-11 items-center bg-primary px-6 text-body text-primary-foreground transition-colors duration-150 ease-standard group-hover:bg-primary-hover motion-reduce:group-active:bg-primary-hover">
      {children}
    </span>
  </a>
);
