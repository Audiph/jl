import type { Metadata } from 'next';
import { ButtonLink } from '../components/button-link';
import { Column } from '../components/column';
import { ContactBlock } from '../components/contact-block';
import { Lab } from '../components/lab';
import { PageSection } from '../components/page-section';
import { RoleEntry } from '../components/role-entry';
import { RowList } from '../components/row-list';
import { TextLink } from '../components/text-link';
import { WorkEntry } from '../components/work-entry';
import { buildMonth } from '../content/build-month';
import { RAVEL_MEASURES } from '../content/measures';
import { PROFILE } from '../content/profile';
import {
  regionsAbroad,
  roleKey,
  ROLES,
  yearsOfSoftware,
  yearsOfSoftwareAbroad,
} from '../content/roles';
import { STUDIES } from '../content/studies';
import {
  ContactText,
  ExperienceText,
  heroBody,
  HeroText,
  homeDescription,
  HowIWorkText,
  LabText,
  LinkLabel,
  nameAndRole,
  testingLine,
  WorkText,
} from '../copy';
import { Route, SectionId } from '../routes';
import { CONTACT_MAILTO } from '../site';

export const metadata: Metadata = {
  title: { absolute: nameAndRole(PROFILE.name) },
  description: homeDescription(
    yearsOfSoftware(ROLES, buildMonth()),
    yearsOfSoftwareAbroad(ROLES, PROFILE.country, buildMonth()),
  ),
  alternates: { canonical: Route.Home },
};

const HOW_I_WORK_LINES: ReadonlyArray<string> = [
  HowIWorkText.Spec,
  testingLine(RAVEL_MEASURES),
  HowIWorkText.Hours,
  HowIWorkText.ClaudeCode,
];

const HomePage = () => (
  <>
    <section className="pt-10">
      <Column>
        <p className="max-w-measure font-medium text-pretty">
          {HeroText.Headline}
        </p>
        <p className="mt-3 max-w-measure text-pretty text-muted-foreground">
          {heroBody(
            PROFILE,
            yearsOfSoftware(ROLES, buildMonth()),
            yearsOfSoftwareAbroad(ROLES, PROFILE.country, buildMonth()),
            regionsAbroad(ROLES, PROFILE.country),
          )}
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-5 text-muted-foreground print:hidden">
          <ButtonLink href={CONTACT_MAILTO}>{LinkLabel.WriteToMe}</ButtonLink>
          <TextLink href={Route.Resume}>{LinkLabel.ReadResume}</TextLink>
        </div>
      </Column>
    </section>
    <PageSection id={SectionId.Work} heading={WorkText.Heading}>
      <p className="mb-4 max-w-measure text-pretty">{WorkText.Body}</p>
      <RowList>
        {STUDIES.map((study) => (
          <WorkEntry key={study.slug} study={study} />
        ))}
      </RowList>
    </PageSection>
    <PageSection id={SectionId.Lab} heading={LabText.Heading} isScreenOnly>
      <Lab />
    </PageSection>
    <PageSection heading={HowIWorkText.Heading}>
      <ul role="list">
        {HOW_I_WORK_LINES.map((line) => (
          <li key={line} className="py-2.5">
            {line}
          </li>
        ))}
      </ul>
    </PageSection>
    <PageSection heading={ExperienceText.Heading}>
      <p className="mb-4 max-w-measure text-pretty">{ExperienceText.Note}</p>
      <RowList>
        {ROLES.map((role) => (
          <RoleEntry key={roleKey(role)} role={role} />
        ))}
      </RowList>
      <p className="mt-4">
        <TextLink href={Route.Resume}>{ExperienceText.FullResume}</TextLink>
      </p>
    </PageSection>
    <PageSection id={SectionId.Contact} heading={ContactText.Heading}>
      <ContactBlock />
    </PageSection>
  </>
);

export default HomePage;
