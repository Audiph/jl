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
  Continue = 'https://resurgence.thrudark.com/',
  MarysLandFarm = 'https://it.maryslandfarm.com/',
}

export const studyHost = (url: StudyUrl): string => new URL(url).host;

export enum StudyKind {
  EmployerProduct = 'employer-product',
  EmployerClient = 'employer-client',
  OwnProduct = 'own-product',
}

interface StudyFacts {
  readonly slug: StudySlug;
  readonly title: string;
  readonly client: Client;
  readonly start: Month;
  readonly stack: ReadonlyArray<Technology>;
  readonly url?: StudyUrl;
}

export interface EmployerProductStudy extends StudyFacts {
  readonly kind: StudyKind.EmployerProduct;
  readonly role: Role;
}

export interface EmployerClientStudy extends StudyFacts {
  readonly kind: StudyKind.EmployerClient;
  readonly role: Role;
}

export interface OwnProductStudy extends StudyFacts {
  readonly kind: StudyKind.OwnProduct;
  readonly role?: undefined;
}

export type Study =
  EmployerProductStudy | EmployerClientStudy | OwnProductStudy;

export const continueStudyTitle = (brandLabel: string): string =>
  `One storefront codebase, ${brandLabel} fashion brands`;

export const STUDIES: ReadonlyArray<Study> = [
  {
    slug: StudySlug.Continue,
    kind: StudyKind.EmployerProduct,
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
    url: StudyUrl.Continue,
  },
  {
    slug: StudySlug.MarysLandFarm,
    kind: StudyKind.EmployerClient,
    title: StudyTitle.MarysLandFarm,
    client: Client.MarysLandFarm,
    role: TEMPO_ROLE,
    start: TEMPO_ROLE.start,
    stack: [Technology.React, Technology.Supabase],
    url: StudyUrl.MarysLandFarm,
  },
  {
    slug: StudySlug.Ravel,
    kind: StudyKind.OwnProduct,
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

export const nextStudy = (studies: ReadonlyArray<Study>, study: Study): Study =>
  studies[(studies.indexOf(study) + 1) % studies.length] ?? study;
