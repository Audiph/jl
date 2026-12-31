import { type Study, STUDIES, StudySlug } from '../../content/studies';

export const studyOf = (slug: StudySlug): Study => {
  const study = STUDIES.find((candidate) => candidate.slug === slug);
  if (study === undefined) throw new Error(`no study ${slug}`);
  return study;
};

export const FACT_TEXTS: Readonly<
  Record<StudySlug, ReadonlyArray<ReadonlyArray<string>>>
> = {
  [StudySlug.Continue]: [
    ['Role', 'Senior Software Engineer, Continue Technologies'],
    ['Client', 'Continue'],
    ['Dates', 'Oct 2024 to now'],
    [
      'Stack',
      'TypeScript, Next.js, React, SWR, MUI, Express, GraphQL, MongoDB, AWS, Docker, Kubernetes',
    ],
    ['Site', 'A live store↗'],
  ],
  [StudySlug.MarysLandFarm]: [
    ['Role', 'Full Stack Software Engineer, Tempo'],
    ['Client', 'Mary’s Land Farm'],
    ['Dates', 'Apr to Jun 2026'],
    ['Stack', 'React, Supabase'],
    ['Site', 'it.maryslandfarm.com↗'],
  ],
  [StudySlug.Ravel]: [
    ['Role', 'My own product'],
    ['Client', 'ravel'],
    ['Dates', 'Nov 2026 to now'],
    [
      'Stack',
      'TypeScript, Node.js, discord.js, FFmpeg, yt-dlp, SQLite, Prisma, Fastify, Vitest',
    ],
  ],
};
