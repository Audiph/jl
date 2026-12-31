import portrait from '../../../content/portrait.webp';
import { Picture } from '../../../components/picture';
import { PROFILE } from '../../../content/profile';
import { HeroText, ResumeText } from '../../../copy';
import { META_IMAGE_ATTRIBUTE } from '../../../meta-images';

const SharePage = () => (
  <div
    {...{ [META_IMAGE_ATTRIBUTE]: '' }}
    className="flex h-157.5 w-300 flex-col justify-between overflow-hidden bg-background p-20 type-share"
  >
    <div className="flex items-center gap-9">
      <Picture
        image={portrait}
        alt=""
        className="size-36 rounded-full outline-3 -outline-offset-3 outline-border"
      />
      <div>
        <p>{PROFILE.name}</p>
        <p className="font-normal text-muted-foreground">{ResumeText.Role}</p>
      </div>
    </div>
    <h1 className="text-pretty">{HeroText.Headline}</h1>
  </div>
);

export default SharePage;
