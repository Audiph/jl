import type { ReactNode } from 'react';
import { buttonVariants } from './ui/button';

interface ButtonLinkProps {
  readonly href: string;
  readonly children: ReactNode;
}

export const ButtonLink = ({ href, children }: ButtonLinkProps) => (
  <a href={href} data-slot="button" className={buttonVariants({ size: 'lg' })}>
    {children}
  </a>
);
