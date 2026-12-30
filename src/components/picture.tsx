import type { StaticImageData } from 'next/image';

interface PictureProps {
  readonly image: StaticImageData;
  readonly alt: string;
  readonly className: string;
}

export const Picture = ({ image, alt, className }: PictureProps) => (
  <img
    src={image.src}
    width={image.width}
    height={image.height}
    alt={alt}
    decoding="async"
    className={className}
  />
);
