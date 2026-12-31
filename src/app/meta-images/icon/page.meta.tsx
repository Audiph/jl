import { IconText } from '../../../copy';
import { META_IMAGE_ATTRIBUTE } from '../../../meta-images';

const IconPage = () => (
  <div
    {...{ [META_IMAGE_ATTRIBUTE]: '' }}
    className="flex size-45 items-center justify-center overflow-hidden bg-background pb-5"
  >
    <h1 className="type-icon text-primary">{IconText.Letters}</h1>
  </div>
);

export default IconPage;
