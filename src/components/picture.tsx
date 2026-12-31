import type { StaticImageData } from 'next/image';

interface PictureProps {
  readonly image: StaticImageData;
  readonly alt: string;
  readonly className: string;
  readonly isMain?: boolean;
}

export const Picture = ({
  image,
  alt,
  className,
  isMain = false,
}: PictureProps) => {
  const picture = (
    <img
      src={image.src}
      width={image.width}
      height={image.height}
      alt={alt}
      decoding="async"
      fetchPriority={isMain ? 'high' : undefined}
      className={className}
    />
  );
  return isMain ? <picture className="contents">{picture}</picture> : picture;
};
