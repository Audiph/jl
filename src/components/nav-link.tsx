'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { MouseEvent, ReactNode } from 'react';
import {
  focusFirstWithoutScroll,
  isModifiedClick,
  samePageTargetId,
} from '../focus';
import type { Route } from '../routes';
import { HIT_AREA } from './hit-area';

interface NavLinkProps {
  readonly href: Route;
  readonly children: ReactNode;
}

export const isCurrentPage = (href: Route, pathname: string): boolean =>
  href === pathname;

export const NavLink = ({ href, children }: NavLinkProps) => {
  const pathname = usePathname();
  const isCurrent = isCurrentPage(href, pathname);
  const focusTarget = (event: MouseEvent<HTMLAnchorElement>) => {
    const id = samePageTargetId(href, pathname);
    if (id !== undefined && !isModifiedClick(event))
      focusFirstWithoutScroll([id]);
  };
  return (
    <Link
      href={href}
      onClick={focusTarget}
      aria-current={isCurrent ? 'page' : undefined}
      className={`relative inline-block rounded-link whitespace-nowrap transition-link duration-150 ease-standard hover:text-foreground active:text-foreground active:transition-none ${HIT_AREA} ${isCurrent ? 'text-foreground' : 'text-muted-foreground'}`}
    >
      {children}
    </Link>
  );
};
