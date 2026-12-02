'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import type { Route } from '../routes';

interface NavLinkProps {
  readonly href: Route;
  readonly children: ReactNode;
}

const FRAGMENT_MARK = '#';

export const isCurrentPage = (href: Route, pathname: string): boolean =>
  !href.includes(FRAGMENT_MARK) && href === pathname;

export const NavLink = ({ href, children }: NavLinkProps) => {
  const isCurrent = isCurrentPage(href, usePathname());
  return (
    <Link
      href={href}
      aria-current={isCurrent ? 'page' : undefined}
      className={`flex min-h-11 items-center px-2 text-body transition-colors duration-150 ease-standard link-underline hover:text-primary ${isCurrent ? 'underline' : 'no-underline'}`}
    >
      {children}
    </Link>
  );
};
