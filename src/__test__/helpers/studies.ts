import { type Study, STUDIES, type StudySlug } from '../../content/studies';

export const studyOf = (slug: StudySlug): Study => {
  const study = STUDIES.find((candidate) => candidate.slug === slug);
  if (study === undefined) throw new Error(`no study ${slug}`);
  return study;
};
