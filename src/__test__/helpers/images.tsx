import { imageConfigDefault } from 'next/dist/shared/lib/image-config';
import { ImageConfigContext } from 'next/dist/shared/lib/image-config-context.shared-runtime';
import type { ReactNode } from 'react';
import nextConfig from '../../../next.config';

interface ExportImagesProps {
  readonly children: ReactNode;
}

export const ExportImages = ({ children }: ExportImagesProps) => (
  <ImageConfigContext value={{ ...imageConfigDefault, ...nextConfig.images }}>
    {children}
  </ImageConfigContext>
);

const STYLE_ATTRIBUTE = /style="[^"]*"/g;

export const NEXT_IMAGE_STYLE = 'style="color:transparent"';

export const styleAttributesOf = (html: string): ReadonlyArray<string> =>
  html.match(STYLE_ATTRIBUTE) ?? [];
