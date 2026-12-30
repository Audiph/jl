'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import type { ProfileText } from '../content/profile';
import type { ResumeText } from '../copy';
import { Route } from '../routes';
import { isCurrentPage } from './nav-link';

interface SiteIdentityProps {
  readonly name: ProfileText;
  readonly role: ResumeText;
  readonly photograph: ReactNode;
}

export const SiteIdentity = ({ name, role, photograph }: SiteIdentityProps) =>
  isCurrentPage(Route.Home, usePathname()) ? (
    <div className="flex items-center gap-3 whitespace-nowrap">
      {photograph}
      <div>
        <h1 className="font-medium">{name}</h1>
        <p className="text-muted-foreground">{role}</p>
      </div>
    </div>
  ) : (
    <Link
      href={Route.Home}
      className="group flex items-center gap-3 rounded-link whitespace-nowrap print:hidden"
    >
      {photograph}
      <span>
        <span className="block font-medium">{name}</span>{' '}
        <span className="block text-muted-foreground transition-link duration-150 ease-standard group-hover:text-foreground group-active:text-foreground group-active:transition-none">
          {role}
        </span>
      </span>
    </Link>
  );
