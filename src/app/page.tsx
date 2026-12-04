import type { Metadata } from 'next';
import { Button } from '../components/button';
import { Container } from '../components/container';
import { DimensionLine } from '../components/dimension-line';
import { Entrance, EntranceElement } from '../components/entrance';
import { HeroHeadline } from '../components/hero-headline';
import { HeroIntro } from '../components/hero-intro';
import { SectionHeading } from '../components/section-heading';
import { TextLink } from '../components/text-link';
import { WorkEntry } from '../components/work-entry';
import { buildMonth } from '../content/build-month';
import { PROFILE } from '../content/profile';
import { regionsAbroad, ROLES, yearsOfSoftware } from '../content/roles';
import { STUDIES } from '../content/studies';
import {
  countWords,
  heroBody,
  HeroText,
  LinkLabel,
  WorkText,
  wordCountLabel,
} from '../copy';
import { EntranceForm, IntroClass, MotionClass } from '../motion/settings';
import { Route, SectionId } from '../routes';
import { CONTACT_MAILTO } from '../site';

export const metadata: Metadata = {
  alternates: { canonical: '/' },
};

const HomePage = () => (
  <>
    <HeroIntro>
      <Container>
        <div className="py-16">
          <HeroHeadline>{HeroText.Headline}</HeroHeadline>
          <div className={`mt-6 ${IntroClass.Line}`}>
            <DimensionLine
              value={wordCountLabel(countWords(HeroText.Headline))}
            />
          </div>
          <p className="mt-8 max-w-prose text-body-lg text-pretty">
            {heroBody(
              PROFILE,
              yearsOfSoftware(ROLES, buildMonth()),
              regionsAbroad(ROLES, PROFILE.country),
            )}
          </p>
          <div
            className={`mt-10 flex flex-wrap items-center gap-x-8 gap-y-4 ${IntroClass.Actions}`}
          >
            <Button href={CONTACT_MAILTO}>{LinkLabel.WriteToMe}</Button>
            <TextLink href={Route.Resume}>{LinkLabel.ReadResume}</TextLink>
          </div>
        </div>
      </Container>
    </HeroIntro>
    <div className="py-16 md:py-24">
      <Entrance
        form={EntranceForm.Section}
        element={EntranceElement.Section}
        id={SectionId.Work}
      >
        <Container>
          <SectionHeading>{WorkText.Heading}</SectionHeading>
          <div className={`mt-6 ${MotionClass.Group}`}>
            <p className="max-w-prose text-body text-pretty">{WorkText.Body}</p>
          </div>
          <ol role="list" className="mt-12 flex flex-col gap-16">
            {STUDIES.map((study) => (
              <WorkEntry key={study.slug} study={study} />
            ))}
          </ol>
        </Container>
      </Entrance>
    </div>
  </>
);

export default HomePage;
