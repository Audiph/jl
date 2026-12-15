'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import type { LinkLabel } from '../copy';
import type { Route } from '../routes';

interface NavLinkProps {
  readonly href: Route;
  readonly children: ReactNode;
  readonly shortLabel?: LinkLabel;
}

export const isCurrentPage = (href: Route, pathname: string): boolean =>
  href === pathname;

export const NavLink = ({ href, children, shortLabel }: NavLinkProps) => {
  const isCurrent = isCurrentPage(href, usePathname());
  return (
    <Link
      href={href}
      aria-current={isCurrent ? 'page' : undefined}
      className={`flex min-h-11 min-w-11 items-center px-3 type-small font-medium text-foreground transition-colors duration-150 ease-standard link-underline hover:text-primary active:text-primary active:transition-none ${isCurrent ? 'underline' : 'no-underline'}`}
    >
      {shortLabel === undefined ? (
        children
      ) : (
        <>
          <span aria-hidden="true" className="xs:hidden">
            {shortLabel}
          </span>
          <span className="sr-only xs:not-sr-only">{children}</span>
        </>
      )}
    </Link>
  );
};
