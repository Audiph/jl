import type { StudySlug } from './content/studies';

export enum Route {
  Home = '/',
  Work = '/#work',
  Resume = '/resume',
  Contact = '/#contact',
  ResumePdf = '/jeff-lagarde-resume.pdf',
  Sitemap = '/sitemap.xml',
}

export const MAIN_ID = 'content';

export enum SectionId {
  Work = 'work',
  Contact = 'contact',
}

export enum RoutePrefix {
  Study = '/work/',
}

export type StudyRoute = `${RoutePrefix.Study}${StudySlug}`;

export type IntroRoute = Route.Home | StudyRoute;

export const studyRoute = (slug: StudySlug): StudyRoute =>
  `${RoutePrefix.Study}${slug}`;
