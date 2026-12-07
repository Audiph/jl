import type { Metadata } from 'next';
import { Container } from '../../components/container';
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
  roleMonths,
  roleWhere,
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
  <Container>
    <div className="flex flex-col gap-12 py-16 print:gap-6 print:py-0">
      <div>
        <h1 className="text-title text-balance">{PROFILE.name}</h1>
        <p className="mt-4 text-body-lg">{ResumeText.Role}</p>
        <p className="text-body text-muted-foreground">
          {resumeLocation(PROFILE)}
        </p>
        <ul role="list" className="mt-6 flex flex-wrap gap-x-8 gap-y-5">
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
        <p className="mt-6 print:hidden">
          <TextLink href={Route.ResumePdf} download>
            {ResumeText.DownloadPdf}
          </TextLink>
        </p>
      </div>
      <p className="max-w-prose text-body text-pretty">
        {resumeSummary(ROLES, PROFILE.country)}
      </p>
      <section>
        <h2 className="text-heading text-balance print:break-after-avoid">
          {ResumeText.Experience}
        </h2>
        <ol role="list" className="mt-6 space-y-8 print:mt-4 print:space-y-4">
          {ROLES.map((role) => (
            <li key={roleKey(role)} className="print:break-inside-avoid">
              <h3 className="text-body-lg text-balance">{role.title}</h3>
              <div className="flex flex-wrap items-baseline gap-x-4">
                <p className="text-body text-muted-foreground">
                  {roleWhere(role, PROFILE.country)}
                </p>
                <p className="font-mono text-label text-muted-foreground uppercase tabular-nums">
                  {roleMonths(role)}
                </p>
              </div>
              <p className="mt-2 max-w-prose text-body text-pretty print:mt-1">
                {role.line}
              </p>
              <p className="mt-1 max-w-prose text-body text-pretty text-muted-foreground">
                {stackText(role.stack)}
              </p>
            </li>
          ))}
        </ol>
      </section>
      <section>
        <h2 className="text-heading text-balance print:break-after-avoid">
          {ResumeText.SelectedWork}
        </h2>
        <ol role="list" className="mt-6 space-y-4 print:mt-4 print:space-y-2">
          {STUDIES.map((study) => (
            <li key={study.slug} className="print:break-inside-avoid">
              <p className="text-body">
                <TextLink href={studyRoute(study.slug)}>{study.title}</TextLink>
              </p>
              <p className="text-body text-muted-foreground">
                {workMetaLine(study)}
              </p>
            </li>
          ))}
        </ol>
      </section>
      <section>
        <h2 className="text-heading text-balance print:break-after-avoid">
          {ResumeText.Education}
        </h2>
        <p className="mt-6 text-body print:mt-4">{educationLine(EDUCATION)}</p>
      </section>
    </div>
  </Container>
);

export default ResumePage;
