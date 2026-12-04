import { CONTINUE_BRAND_LABEL } from './measures';
import type { Month } from './build-month';
import { CONTINUE_ROLE, type Role, TEMPO_ROLE } from './roles';

export enum StudySlug {
  Continue = 'continue',
  MarysLandFarm = 'marys-land-farm',
  Ravel = 'ravel',
}

export enum Client {
  Continue = 'Continue',
  MarysLandFarm = 'Mary’s Land Farm',
  Ravel = 'ravel',
}

export enum StudyTitle {
  MarysLandFarm = 'Farm visits, booked and checked in by QR code',
  Ravel = 'A Discord music bot that keeps its queue through a restart',
}

export enum Technology {
  TypeScript = 'TypeScript',
  NextJs = 'Next.js',
  React = 'React',
  Swr = 'SWR',
  Mui = 'MUI',
  Express = 'Express',
  GraphQl = 'GraphQL',
  MongoDb = 'MongoDB',
  Aws = 'AWS',
  Docker = 'Docker',
  Kubernetes = 'Kubernetes',
  ShadcnUi = 'shadcn/ui',
  Supabase = 'Supabase',
  NodeJs = 'Node.js',
  DiscordJs = 'discord.js',
  Ffmpeg = 'FFmpeg',
  YtDlp = 'yt-dlp',
  Sqlite = 'SQLite',
  Prisma = 'Prisma',
  Fastify = 'Fastify',
  Vitest = 'Vitest',
}

export enum StudyUrl {
  MarysLandFarm = 'https://it.maryslandfarm.com/',
}

export interface Study {
  readonly slug: StudySlug;
  readonly title: string;
  readonly client: Client;
  readonly role?: Role;
  readonly start: Month;
  readonly stack: ReadonlyArray<Technology>;
  readonly url?: StudyUrl;
}

export const continueStudyTitle = (brandLabel: string): string =>
  `One storefront codebase, ${brandLabel} fashion brands`;

export const STUDIES: ReadonlyArray<Study> = [
  {
    slug: StudySlug.Continue,
    title: continueStudyTitle(CONTINUE_BRAND_LABEL),
    client: Client.Continue,
    role: CONTINUE_ROLE,
    start: CONTINUE_ROLE.start,
    stack: [
      Technology.TypeScript,
      Technology.NextJs,
      Technology.React,
      Technology.Swr,
      Technology.Mui,
      Technology.Express,
      Technology.GraphQl,
      Technology.MongoDb,
      Technology.Aws,
      Technology.Docker,
      Technology.Kubernetes,
    ],
  },
  {
    slug: StudySlug.MarysLandFarm,
    title: StudyTitle.MarysLandFarm,
    client: Client.MarysLandFarm,
    role: TEMPO_ROLE,
    start: TEMPO_ROLE.start,
    stack: [
      Technology.TypeScript,
      Technology.NextJs,
      Technology.React,
      Technology.ShadcnUi,
      Technology.Supabase,
    ],
    url: StudyUrl.MarysLandFarm,
  },
  {
    slug: StudySlug.Ravel,
    title: StudyTitle.Ravel,
    client: Client.Ravel,
    start: { year: 2026, month: 11 },
    stack: [
      Technology.TypeScript,
      Technology.NodeJs,
      Technology.DiscordJs,
      Technology.Ffmpeg,
      Technology.YtDlp,
      Technology.Sqlite,
      Technology.Prisma,
      Technology.Fastify,
      Technology.Vitest,
    ],
  },
];
