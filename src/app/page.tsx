import type { Metadata } from 'next';
import Image from 'next/image';
import { Button } from '../components/button';
import { Container } from '../components/container';
import { CopyAddress } from '../components/copy-address';
import { DimensionLine } from '../components/dimension-line';
import { Entrance } from '../components/entrance';
import { HeroHeadline } from '../components/hero-headline';
import { HeroIntro } from '../components/hero-intro';
import { SectionHeading } from '../components/section-heading';
import { TextLink } from '../components/text-link';
import { WorkEntry } from '../components/work-entry';
import { buildMonth } from '../content/build-month';
import { RAVEL_MEASURES } from '../content/measures';
import portrait from '../content/portrait.webp';
import { PROFILE, ProfileUrl } from '../content/profile';
import { regionsAbroad, ROLES, yearsOfSoftware } from '../content/roles';
import { STUDIES } from '../content/studies';
import {
  ContactText,
  countWords,
  ExperienceText,
  heroBody,
  HeroText,
  HowIWorkText,
  LinkLabel,
  roleMonths,
  rolesCount,
  roleWhere,
  testingLine,
  WorkText,
  wordCountLabel,
} from '../copy';
import {
  EntranceElement,
  EntranceForm,
  IntroClass,
  MotionClass,
} from '../motion/settings';
import { Route, SectionId } from '../routes';
import { CONTACT_ADDRESS, CONTACT_MAILTO } from '../site';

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
    <Entrance form={EntranceForm.Section} element={EntranceElement.Section}>
      <Container>
        <SectionHeading>{HowIWorkText.Heading}</SectionHeading>
        <div
          className={`mt-12 grid gap-8 md:grid-cols-2 md:items-start md:gap-12 ${MotionClass.Group}`}
        >
          <div className="relative aspect-square w-full max-w-120 overflow-hidden after:pointer-events-none after:absolute after:inset-0 after:outline-1 after:-outline-offset-1 after:outline-image-edge">
            <Image
              src={portrait.src}
              width={portrait.width}
              height={portrait.height}
              alt={PROFILE.name}
              className="size-full"
            />
          </div>
          <ul role="list" className="flex max-w-prose flex-col gap-6 text-body">
            <li>{HowIWorkText.Spec}</li>
            <li>{testingLine(RAVEL_MEASURES)}</li>
            <li>{HowIWorkText.Hours}</li>
            <li>{HowIWorkText.ClaudeCode}</li>
          </ul>
        </div>
      </Container>
    </Entrance>
    <Entrance form={EntranceForm.Section} element={EntranceElement.Section}>
      <Container>
        <SectionHeading>{ExperienceText.Heading}</SectionHeading>
        <div className={`mt-6 ${MotionClass.Line}`}>
          <DimensionLine value={rolesCount(ROLES)} />
        </div>
        <div className={`mt-6 ${MotionClass.Group}`}>
          <p className="max-w-prose text-body text-pretty">
            {ExperienceText.Note}
          </p>
          <ol role="list" className="mt-12 flex flex-col gap-10">
            {ROLES.map((role) => (
              <li
                key={`${role.company}-${role.start.year}`}
                className="grid gap-2 md:grid-cols-3 md:gap-12"
              >
                <p className="font-mono text-label text-muted-foreground uppercase tabular-nums md:pt-1.5">
                  {roleMonths(role)}
                </p>
                <div className="md:col-span-2">
                  <h3 className="text-heading text-balance">{role.title}</h3>
                  <p className="mt-1 text-body text-muted-foreground">
                    {roleWhere(role, PROFILE.country)}
                  </p>
                  <p className="mt-2 max-w-prose text-body text-pretty">
                    {role.line}
                  </p>
                </div>
              </li>
            ))}
          </ol>
          <p className="mt-12">
            <TextLink href={Route.Resume}>{ExperienceText.FullResume}</TextLink>
          </p>
        </div>
      </Container>
    </Entrance>
    <Entrance
      form={EntranceForm.Section}
      element={EntranceElement.Section}
      id={SectionId.Contact}
    >
      <Container>
        <SectionHeading>{ContactText.Heading}</SectionHeading>
        <div className={`mt-6 ${MotionClass.Group}`}>
          <p className="max-w-prose text-body text-pretty">
            {ContactText.Body}
          </p>
          <div className="mt-10 flex flex-wrap items-baseline gap-x-6 gap-y-4">
            <p className="text-heading break-all">
              <TextLink href={CONTACT_MAILTO}>{CONTACT_ADDRESS}</TextLink>
            </p>
            <CopyAddress
              copyLabel={ContactText.CopyAddress}
              copiedLabel={ContactText.Copied}
              refusedLine={ContactText.CopyRefused}
            />
          </div>
          <ul role="list" className="mt-10 flex flex-wrap gap-x-8 gap-y-4">
            <li>
              <TextLink href={ProfileUrl.GitHub}>{LinkLabel.GitHub}</TextLink>
            </li>
            <li>
              <TextLink href={ProfileUrl.LinkedIn}>
                {LinkLabel.LinkedIn}
              </TextLink>
            </li>
            <li>
              <TextLink href={Route.Resume}>{LinkLabel.Resume}</TextLink>
            </li>
          </ul>
        </div>
      </Container>
    </Entrance>
  </>
);

export default HomePage;
