import { IconText } from '../../../copy';
import { META_IMAGE_ATTRIBUTE } from '../../../meta-images';

const IconPage = () => (
  <div
    {...{ [META_IMAGE_ATTRIBUTE]: '' }}
    className="flex size-45 items-center justify-center overflow-hidden bg-background"
  >
    <h1 className="font-headline text-icon font-stretch-condensed text-primary">
      {IconText.Letters}
    </h1>
  </div>
);

export default IconPage;
