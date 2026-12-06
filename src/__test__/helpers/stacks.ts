import type { Technology } from '../../content/technologies';

export const STACK_SEPARATOR = ', ';

export const repeatedTechnologies = (
  stack: ReadonlyArray<Technology>,
): ReadonlyArray<Technology> =>
  stack.filter((technology, index) => stack.indexOf(technology) !== index);

export const STACKS_OF_THE_TABLE: ReadonlyArray<string> = [
  'TypeScript, Next.js, React, SWR, MUI, Express, GraphQL, MongoDB, AWS, Docker, Kubernetes',
  'TypeScript, Next.js, React, shadcn/ui, Tailwind CSS, Supabase, Storybook, Playwright',
  'TypeScript, Next.js, React, shadcn/ui, Tailwind CSS, Recharts, Nivo, Storybook',
  'TypeScript, Next.js, React, Lit, Payload CMS, Fastify, Prisma, PostgreSQL, n8n, Docker, Kubernetes, Cloudflare',
  'TypeScript, Next.js, React, shadcn/ui, Tailwind CSS, Express, MongoDB, PostgreSQL, Docker, DigitalOcean',
  'TypeScript, Python, React, Nx, FastAPI, Docker, Azure DevOps',
  'TypeScript, React, Adobe Experience Manager, NestJS, GraphQL, MongoDB, Jest, React Testing Library, WebdriverIO, JMeter, Docker, Azure, Kubernetes',
  'PowerShell, Bash',
];
