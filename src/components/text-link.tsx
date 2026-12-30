import Link from 'next/link';
import type { ReactNode } from 'react';
import { Glyph } from '../copy';
import { HIT_AREA } from './hit-area';

interface TextLinkProps {
  readonly href: string;
  readonly children: ReactNode;
  readonly download?: boolean;
}

const EXTERNAL_ADDRESS = /^https?:\/\//;

const LINK_CLASSES = `relative inline-block rounded-link underline decoration-current/35 transition-link duration-150 ease-standard link-underline hover:text-foreground hover:decoration-current active:text-foreground active:decoration-current active:transition-none ${HIT_AREA}`;

export const TextLink = ({
  href,
  children,
  download = false,
}: TextLinkProps) => {
  const content = (
    <>
      {children}
      {EXTERNAL_ADDRESS.test(href) ? (
        <span aria-hidden="true" className="ml-1 inline-block font-mono">
          {Glyph.ExternalLink}
        </span>
      ) : null}
    </>
  );
  return download ? (
    <a href={href} download className={LINK_CLASSES}>
      {content}
    </a>
  ) : (
    <Link href={href} className={LINK_CLASSES}>
      {content}
    </Link>
  );
};
