import { cn } from 'cn';
import type { ReactNode } from 'react';
import { buttonVariants } from './ui/button';

interface ButtonLinkProps {
  readonly href: string;
  readonly children: ReactNode;
}

const ACTION_BUTTON = cn(buttonVariants({ size: 'default' }), 'px-4');

export const ButtonLink = ({ href, children }: ButtonLinkProps) => (
  <a href={href} data-slot="button" className={ACTION_BUTTON}>
    {children}
  </a>
);
