import type { Metadata } from 'next';
import Image from 'next/image';
import { ButtonLink } from '../components/button-link';
import { CAPTURE_FRAME } from '../components/capture-frame';
import { Container } from '../components/container';
import { ContactBlock } from '../components/contact-block';
import { DimensionLine } from '../components/dimension-line';
import { HeroHeadline } from '../components/hero-headline';
import { HeroIntro } from '../components/hero-intro';
import { SECTION_BAND } from '../components/section-band';
import { SectionHeading } from '../components/section-heading';
import { TextLink } from '../components/text-link';
import { WorkEntry } from '../components/work-entry';
import { buildMonth } from '../content/build-month';
import { RAVEL_MEASURES } from '../content/measures';
import portrait from '../content/portrait.webp';
import { PROFILE } from '../content/profile';
import {
  regionsAbroad,
  roleKey,
  ROLES,
  yearsOfSoftware,
} from '../content/roles';
import { STUDIES } from '../content/studies';
import {
  ContactText,
  countWords,
  ExperienceText,
  heroBody,
  HeroText,
  homeDescription,
  HowIWorkText,
  LinkLabel,
  nameAndRole,
  roleMonths,
  rolesCount,
  roleWhere,
  testingLine,
  WorkText,
  wordCountLabel,
} from '../copy';
import { IntroClass } from '../motion/settings';
import { Route, SectionId } from '../routes';
import { CONTACT_MAILTO } from '../site';

export const metadata: Metadata = {
  title: { absolute: nameAndRole(PROFILE.name) },
  description: homeDescription(yearsOfSoftware(ROLES, buildMonth())),
  alternates: { canonical: Route.Home },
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
          <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
            <ButtonLink href={CONTACT_MAILTO}>{LinkLabel.WriteToMe}</ButtonLink>
            <TextLink href={Route.Resume}>{LinkLabel.ReadResume}</TextLink>
          </div>
        </div>
      </Container>
    </HeroIntro>
    <section id={SectionId.Work} className={SECTION_BAND}>
      <Container>
        <SectionHeading>{WorkText.Heading}</SectionHeading>
        <p className="mt-6 max-w-prose text-body text-pretty">
          {WorkText.Body}
        </p>
        <ol role="list" className="mt-12 flex flex-col gap-16">
          {STUDIES.map((study) => (
            <WorkEntry key={study.slug} study={study} />
          ))}
        </ol>
      </Container>
    </section>
    <section className={SECTION_BAND}>
      <Container>
        <SectionHeading>{HowIWorkText.Heading}</SectionHeading>
        <div className="mt-12 grid gap-8 md:grid-cols-2 md:items-start md:gap-12">
          <div className={CAPTURE_FRAME}>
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
    </section>
    <section className={SECTION_BAND}>
      <Container>
        <SectionHeading>{ExperienceText.Heading}</SectionHeading>
        <div className="mt-6">
          <DimensionLine value={rolesCount(ROLES)} />
        </div>
        <div className="mt-6">
          <p className="max-w-prose text-body text-pretty">
            {ExperienceText.Note}
          </p>
          <ol role="list" className="mt-12 flex flex-col gap-10">
            {ROLES.map((role) => (
              <li
                key={roleKey(role)}
                className="grid gap-y-1 md:grid-cols-2 md:items-baseline md:gap-x-12"
              >
                <h3 className="text-heading text-balance md:col-start-2">
                  {role.title}
                </h3>
                <p className="text-body text-muted-foreground md:col-start-2">
                  {roleWhere(role, PROFILE.country)}
                </p>
                <p className="font-mono text-label text-muted-foreground uppercase tabular-nums md:col-start-1 md:row-start-1">
                  {roleMonths(role)}
                </p>
                <p className="mt-1 max-w-prose text-body text-pretty md:col-start-2">
                  {role.line}
                </p>
              </li>
            ))}
          </ol>
          <p className="mt-12">
            <TextLink href={Route.Resume}>{ExperienceText.FullResume}</TextLink>
          </p>
        </div>
      </Container>
    </section>
    <section id={SectionId.Contact} className={SECTION_BAND}>
      <Container>
        <SectionHeading>{ContactText.Heading}</SectionHeading>
        <div className="mt-6">
          <ContactBlock />
        </div>
      </Container>
    </section>
  </>
);

export default HomePage;
