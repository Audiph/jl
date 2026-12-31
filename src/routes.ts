import type { StudySlug } from './content/studies';

export enum Route {
  Home = '/',
  Work = '/#work',
  Lab = '/#lab',
  Resume = '/resume',
  ResumePdf = '/jeff-lagarde-resume.pdf',
  Sitemap = '/sitemap.xml',
}

export const MAIN_ID = 'content';

export enum SectionId {
  Work = 'work',
  Lab = 'lab',
  Contact = 'contact',
}

const HEADING_SUFFIX = 'heading';

export const sectionHeadingId = (id: SectionId): string =>
  `${id}-${HEADING_SUFFIX}`;

export enum RoutePrefix {
  Study = '/work/',
}

export type StudyRoute = `${RoutePrefix.Study}${StudySlug}`;

export type IntroRoute = Route.Home | StudyRoute;

export const studyRoute = (slug: StudySlug): StudyRoute =>
  `${RoutePrefix.Study}${slug}`;
