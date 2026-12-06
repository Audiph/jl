import Link from 'next/link';
import type { ReactNode } from 'react';
import { Glyph } from '../copy';

interface TextLinkProps {
  readonly href: string;
  readonly children: ReactNode;
  readonly download?: boolean;
}

const EXTERNAL_ADDRESS = /^https?:\/\//;

const LINK_CLASSES =
  'relative inline-block underline decoration-muted-foreground transition-colors duration-150 ease-standard link-underline before:absolute before:top-1/2 before:left-1/2 before:size-full before:min-h-11 before:min-w-11 before:-translate-1/2 hover:decoration-foreground active:decoration-foreground active:transition-none';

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
