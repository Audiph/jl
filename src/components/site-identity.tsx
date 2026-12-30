'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import portrait from '../content/portrait-small.webp';
import type { ProfileText } from '../content/profile';
import type { ResumeText } from '../copy';
import { Route } from '../routes';
import { isCurrentPage } from './nav-link';

interface SiteIdentityProps {
  readonly name: ProfileText;
  readonly role: ResumeText;
}

const BLOCK = 'flex items-center gap-3 whitespace-nowrap';

const Photograph = () => (
  <Image
    src={portrait.src}
    width={portrait.width}
    height={portrait.height}
    alt=""
    loading="eager"
    className="size-10 rounded-full outline-1 -outline-offset-1 outline-border"
  />
);

export const SiteIdentity = ({ name, role }: SiteIdentityProps) =>
  isCurrentPage(Route.Home, usePathname()) ? (
    <div className={BLOCK}>
      <Photograph />
      <div>
        <h1 className="font-medium">{name}</h1>
        <p className="text-muted-foreground">{role}</p>
      </div>
    </div>
  ) : (
    <Link
      href={Route.Home}
      className={`group rounded-link print:hidden ${BLOCK}`}
    >
      <Photograph />
      <span>
        <span className="block font-medium">{name}</span>{' '}
        <span className="block text-muted-foreground transition-link duration-150 ease-standard group-hover:text-foreground group-active:text-foreground group-active:transition-none">
          {role}
        </span>
      </span>
    </Link>
  );
