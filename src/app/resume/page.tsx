import type { Metadata } from 'next';
import { Container } from '../../components/container';
import { FIRST_SCREEN_BAND } from '../../components/section-band';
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
  <div className={`${FIRST_SCREEN_BAND} print:py-0`}>
    <Container>
      <div className="flex flex-col gap-12 print:gap-6">
        <div>
          <h1 className="type-title text-balance">{PROFILE.name}</h1>
          <p className="mt-4 type-lead">{ResumeText.Role}</p>
          <p className="type-body text-muted-foreground">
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
        <p className="max-w-body type-body text-pretty">
          {resumeSummary(ROLES, PROFILE.country)}
        </p>
        <section>
          <h2 className="type-heading text-balance print:break-after-avoid">
            {ResumeText.Experience}
          </h2>
          <ol role="list" className="mt-6 space-y-8 print:mt-4 print:space-y-4">
            {ROLES.map((role) => (
              <li key={roleKey(role)} className="print:break-inside-avoid">
                <h3 className="type-lead text-balance">{role.title}</h3>
                <div className="flex flex-wrap items-baseline gap-x-4">
                  <p className="type-body text-muted-foreground">
                    {roleWhere(role, PROFILE.country)}
                  </p>
                  <p className="type-label text-muted-foreground">
                    {roleMonths(role)}
                  </p>
                </div>
                <p className="mt-2 max-w-body type-body text-pretty print:mt-1">
                  {role.line}
                </p>
                <p className="mt-1 max-w-body type-body text-pretty text-muted-foreground">
                  {stackText(role.stack)}
                </p>
              </li>
            ))}
          </ol>
        </section>
        <section>
          <h2 className="type-heading text-balance print:break-after-avoid">
            {ResumeText.SelectedWork}
          </h2>
          <ol role="list" className="mt-6 space-y-4 print:mt-4 print:space-y-2">
            {STUDIES.map((study) => (
              <li key={study.slug} className="print:break-inside-avoid">
                <p className="type-body">
                  <TextLink href={studyRoute(study.slug)}>
                    {study.title}
                  </TextLink>
                </p>
                <p className="type-body text-muted-foreground">
                  {workMetaLine(study)}
                </p>
              </li>
            ))}
          </ol>
        </section>
        <section>
          <h2 className="type-heading text-balance print:break-after-avoid">
            {ResumeText.Education}
          </h2>
          <p className="mt-6 type-body print:mt-4">
            {educationLine(EDUCATION)}
          </p>
        </section>
      </div>
    </Container>
  </div>
);

export default ResumePage;
