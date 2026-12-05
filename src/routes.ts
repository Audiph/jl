import type { StudySlug } from './content/studies';

export enum Route {
  Home = '/',
  Work = '/#work',
  Resume = '/resume',
  Contact = '/#contact',
}

export enum SectionId {
  Work = 'work',
  Contact = 'contact',
}

export enum RoutePrefix {
  Study = '/work/',
}

export const studyRoute = (slug: StudySlug): string =>
  `${RoutePrefix.Study}${slug}`;
