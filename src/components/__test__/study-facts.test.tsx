import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { classesOf } from '../../__test__/helpers/classes';
import { studyOf } from '../../__test__/helpers/studies';
import { StudySlug, StudyUrl } from '../../content/studies';
import { StudyText, studyFacts } from '../../copy';
import { StudyFacts } from '../study-facts';

const renderFacts = (slug: StudySlug): HTMLElement =>
  render(<StudyFacts facts={studyFacts(studyOf(slug))} />).container;

const pairsOf = (
  container: HTMLElement,
): ReadonlyArray<ReadonlyArray<string>> =>
  Array.from(container.querySelectorAll('dl > div'), (pair) =>
    Array.from(pair.children, (part) => `${part.tagName} ${part.textContent}`),
  );

describe('the facts of a study (index-pages R-02)', () => {
  it.each([
    [
      StudySlug.Continue,
      [
        ['DT Role', 'DD Senior Software Engineer, Continue Technologies'],
        ['DT Client', 'DD Continue'],
        ['DT Dates', 'DD Oct 2024 to now'],
        [
          'DT Stack',
          'DD TypeScript, Next.js, React, SWR, MUI, Express, GraphQL, MongoDB, AWS, Docker, Kubernetes',
        ],
        ['DT Site', 'DD A live store↗'],
      ],
    ],
    [
      StudySlug.MarysLandFarm,
      [
        ['DT Role', 'DD Full Stack Software Engineer, Tempo'],
        ['DT Client', 'DD Mary’s Land Farm'],
        ['DT Dates', 'DD Apr to Jun 2026'],
        ['DT Stack', 'DD React, Supabase'],
        ['DT Site', 'DD it.maryslandfarm.com↗'],
      ],
    ],
    [
      StudySlug.Ravel,
      [
        ['DT Role', 'DD My own product'],
        ['DT Client', 'DD ravel'],
        ['DT Dates', 'DD Nov 2026 to now'],
        [
          'DT Stack',
          'DD TypeScript, Node.js, discord.js, FFmpeg, yt-dlp, SQLite, Prisma, Fastify, Vitest',
        ],
      ],
    ],
  ])(
    '%s has each label with its value, in one list of pairs',
    (slug, facts) => {
      expect(pairsOf(renderFacts(slug))).toEqual(facts);
    },
  );

  it.each([
    [StudySlug.Continue, StudyText.LiveStore, StudyUrl.Continue],
    [StudySlug.MarysLandFarm, 'it.maryslandfarm.com', StudyUrl.MarysLandFarm],
  ])('%s has one link, %s, to its site', (slug, name, address) => {
    const links = within(renderFacts(slug)).getAllByRole('link');
    expect(links).toEqual([screen.getByRole('link', { name })]);
    expect(links[0]?.getAttribute('href')).toBe(address);
  });

  it('ravel has no Site and no link', () => {
    renderFacts(StudySlug.Ravel);
    expect(screen.queryByText(StudyText.Site)).toBeNull();
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('starts 16px below the title, with 6px above and below each fact, and each value on the line of its label, from 96px (index-pages R-04)', () => {
    const list = renderFacts(StudySlug.Continue).querySelector('dl');
    expect(classesOf(list)).toEqual(['mt-4']);
    const pairs = Array.from(list?.children ?? []);
    expect(pairs.map((pair) => classesOf(pair))).toEqual(
      pairs.map(() => ['flex', 'py-1.5']),
    );
    expect(
      pairs.map((pair) => Array.from(pair.children, (part) => classesOf(part))),
    ).toEqual(
      pairs.map(() => [
        ['w-24', 'shrink-0', 'text-muted-foreground'],
        ['min-w-0', 'flex-1', 'text-pretty', 'text-foreground'],
      ]),
    );
  });
});
