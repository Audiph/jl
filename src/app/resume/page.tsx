import type { Metadata } from 'next';
import { Column } from '../../components/column';
import { PageSection } from '../../components/page-section';
import { RoleEntry } from '../../components/role-entry';
import { TextLink } from '../../components/text-link';
import { EDUCATION } from '../../content/education';
import { PROFILE, ProfileUrl } from '../../content/profile';
import { roleKey, ROLES } from '../../content/roles';
import { STUDIES } from '../../content/studies';
import {
  educationLine,
  PageTitle,
  resumeDescription,
  resumeLocation,
  resumeSummary,
  ResumeText,
  stackText,
  urlText,
  workMetaLine,
} from '../../copy';
import { Route, studyRoute } from '../../routes';
import { CONTACT_ADDRESS, CONTACT_MAILTO, SITE_URL } from '../../site';

export const metadata: Metadata = {
  title: PageTitle.Resume,
  description: resumeDescription(PROFILE.name),
  alternates: { canonical: Route.Resume },
};

const ResumePage = () => (
  <>
    <section className="pt-10 text-muted-foreground print:pt-0">
      <Column>
        <h1 className="sr-only font-medium text-foreground print:not-sr-only">
          {PROFILE.name}
        </h1>
        <p className="sr-only print:not-sr-only">{ResumeText.Role}</p>
        <p>{resumeLocation(PROFILE)}</p>
        <ul role="list" className="mt-4 flex flex-wrap gap-5 print:gap-y-1">
          <li>
            <TextLink href={CONTACT_MAILTO}>{CONTACT_ADDRESS}</TextLink>
          </li>
          <li>
            <TextLink href={Route.Home}>{urlText(SITE_URL)}</TextLink>
          </li>
          <li>
            <TextLink href={ProfileUrl.GitHub}>
              {urlText(ProfileUrl.GitHub)}
            </TextLink>
          </li>
          <li className="wrap-anywhere">
            <TextLink href={ProfileUrl.LinkedIn}>
              {urlText(ProfileUrl.LinkedIn)}
            </TextLink>
          </li>
        </ul>
        <p className="mt-5 print:hidden">
          <TextLink href={Route.ResumePdf} download>
            {ResumeText.DownloadPdf}
          </TextLink>
        </p>
        <p className="mt-6 max-w-measure text-pretty">
          {resumeSummary(ROLES, PROFILE.country)}
        </p>
      </Column>
    </section>
    <PageSection heading={ResumeText.Experience}>
      <ol role="list">
        {ROLES.map((role) => (
          <RoleEntry key={roleKey(role)} role={role}>
            <p className="mt-1 max-w-measure text-pretty">{role.line}</p>
            <p className="max-w-measure text-pretty">{stackText(role.stack)}</p>
          </RoleEntry>
        ))}
      </ol>
    </PageSection>
    <PageSection heading={ResumeText.SelectedWork}>
      <ol role="list">
        {STUDIES.map((study) => (
          <li key={study.slug} className="py-2.5 print:break-inside-avoid">
            <p className="font-medium text-foreground">
              <TextLink href={studyRoute(study.slug)}>{study.title}</TextLink>
            </p>
            <p>{workMetaLine(study)}</p>
          </li>
        ))}
      </ol>
    </PageSection>
    <PageSection heading={ResumeText.Education}>
      <p>{educationLine(EDUCATION)}</p>
    </PageSection>
  </>
);

export default ResumePage;
