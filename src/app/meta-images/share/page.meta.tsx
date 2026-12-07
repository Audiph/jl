import { DimensionLine } from '../../../components/dimension-line';
import { HEADLINE_TYPE } from '../../../components/hero-headline';
import { countWords, HeroText, wordCountLabel } from '../../../copy';
import { META_IMAGE_ATTRIBUTE } from '../../../meta-images';

const SharePage = () => (
  <div
    {...{ [META_IMAGE_ATTRIBUTE]: '' }}
    className="flex h-157.5 w-page flex-col justify-center overflow-hidden bg-background px-12"
  >
    <h1 className={`${HEADLINE_TYPE} text-balance`}>{HeroText.Headline}</h1>
    <div className="mt-6">
      <DimensionLine value={wordCountLabel(countWords(HeroText.Headline))} />
    </div>
  </div>
);

export default SharePage;
