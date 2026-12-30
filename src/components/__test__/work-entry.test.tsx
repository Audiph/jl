import { render, screen, within } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { classesOf } from '../../__test__/helpers/classes';
import { studyOf } from '../../__test__/helpers/studies';
import { CONTINUE_BRAND_COUNT, RAVEL_MEASURES } from '../../content/measures';
import { type Study, StudySlug } from '../../content/studies';
import { formatCount } from '../../format';
import { Glyph, valueText, WORK_ENTRY_VALUES } from '../../copy';
import { WorkEntry } from '../work-entry';

const SMALL_CAPTURE_SIDE = '216';
const TEXT_NODE_JOIN = '|';
const RAVEL_VALUE = valueText(WORK_ENTRY_VALUES[StudySlug.Ravel]);

const renderEntry = (study: Study = studyOf(StudySlug.Ravel)): HTMLElement =>
  render(
    <ol>
      <WorkEntry study={study} />
    </ol>,
  ).container;

const arrowOf = (container: HTMLElement): HTMLElement =>
  within(container).getByText(Glyph.ExternalLink);

const textNodesOf = (element: Element | null): ReadonlyArray<string> =>
  Array.from(element?.childNodes ?? [])
    .filter((node) => node.nodeType === Node.TEXT_NODE)
    .map((node) => node.textContent ?? '');

describe('a work row (index-home R-01, R-02)', () => {
  it.each([
    [
      StudySlug.Continue,
      `One storefront codebase, ${CONTINUE_BRAND_COUNT}+ fashion brands`,
      'Continue, 2024 to now',
      `${CONTINUE_BRAND_COUNT}+ brands`,
    ],
    [
      StudySlug.MarysLandFarm,
      'Farm visits, booked and checked in by QR code',
      'Mary’s Land Farm, built at Tempo, 2026',
      'Apr to Jun 2026',
    ],
    [
      StudySlug.Ravel,
      'A Discord music bot that keeps its queue through a restart',
      'ravel, my own product, 2026',
      `${formatCount(RAVEL_MEASURES.tests)} tests`,
    ],
  ])(
    '%s has its small capture, its title with "↗", its meta line and its value, in that sequence',
    (slug, title, meta, value) => {
      const container = renderEntry(studyOf(slug));
      expect(container.querySelector('img')?.getAttribute('src')).toBe(
        `/_next/static/media/${slug}-small.webp`,
      );
      expect(
        Array.from(container.querySelectorAll('img, h3, p'), (part) => [
          part.tagName,
          part.textContent,
        ]),
      ).toEqual([
        ['IMG', ''],
        ['H3', `${title}${Glyph.ExternalLink}`],
        ['P', meta],
        ['P', value],
      ]);
      expect(
        screen.getByRole('heading', { level: 3, name: title }),
      ).toBeTruthy();
    },
  );

  it('is one link to its study around all of the row, with no name and no description of its own: its text is its name', () => {
    const container = renderEntry();
    const link = screen.getByRole('link');
    expect(link.getAttribute('href')).toBe('/work/ravel');
    expect(
      link.getAttributeNames().filter((name) => name.startsWith('aria-')),
    ).toEqual([]);
    expect(container.querySelector('li')?.getAttributeNames()).toEqual([]);
    expect(Array.from(container.querySelector('li')?.children ?? [])).toEqual([
      link,
    ]);
    expect(container.querySelectorAll('*[id]')).toHaveLength(0);
  });

  it('keeps the space before the last word of the title in the name that Safari gives: its text wraps with the spaces preserved', () => {
    expect(classesOf(renderEntry().querySelector('h3'))).toContain(
      'whitespace-pre-wrap',
    );
  });

  it('keeps the space before the last word in the string of the words before it, so the name has no joined words', () => {
    const heading = renderEntry().querySelector('h3');
    expect(textNodesOf(heading).join(TEXT_NODE_JOIN)).toBe(
      'A Discord music bot that keeps its queue through a ',
    );
    expect(
      textNodesOf(heading?.firstElementChild ?? null).join(TEXT_NODE_JOIN),
    ).toBe('restart');
  });

  it('a title of one word shows that word one time', () => {
    const study = { ...studyOf(StudySlug.Ravel), title: 'ravel' };
    expect(renderEntry(study).querySelector('h3')?.textContent).toBe(
      `ravel${Glyph.ExternalLink}`,
    );
  });
});

describe('the look of a work row (index-home R-03, R-20, R-28)', () => {
  it('has 10px above and below, a corner of 10px for the focus ring, and its capture 16px before the text, at the top below sm and at the centre from sm', () => {
    renderEntry();
    expect(classesOf(screen.getByRole('link'))).toEqual(
      expect.arrayContaining([
        'group',
        'relative',
        'flex',
        'items-start',
        'gap-4',
        'rounded-row',
        'py-2.5',
        'sm:items-center',
      ]),
    );
  });

  it('has the capture at 56px, 4px below the top, and at 72px from sm, with a corner of 10px and an inset edge in --border', () => {
    const image = renderEntry().querySelector('img');
    expect([
      image?.getAttribute('width'),
      image?.getAttribute('height'),
      image?.getAttribute('alt'),
    ]).toEqual([SMALL_CAPTURE_SIDE, SMALL_CAPTURE_SIDE, '']);
    expect(classesOf(image)).toEqual([
      'mt-1',
      'size-14',
      'shrink-0',
      'rounded-row',
      'outline-1',
      '-outline-offset-1',
      'outline-border',
      'sm:mt-0',
      'sm:size-18',
    ]);
  });

  it('has the value as the last line below sm, and at the right end from sm, 16px or more after the text', () => {
    const value = within(renderEntry()).getByText(RAVEL_VALUE);
    expect(classesOf(value)).toEqual(['type-value']);
    expect(classesOf(value.parentElement)).toEqual([
      'flex',
      'min-w-0',
      'flex-1',
      'flex-col',
      'sm:flex-row',
      'sm:items-center',
      'sm:justify-between',
      'sm:gap-4',
    ]);
  });

  it('has its title at weight 500 in --foreground, and "↗" on the line of the last word, in the mono face at weight 400 and quiet, 6px after it, hidden from a screen reader', () => {
    const container = renderEntry();
    const arrow = arrowOf(container);
    expect(classesOf(container.querySelector('h3'))).toEqual([
      'font-medium',
      'whitespace-pre-wrap',
      'text-foreground',
    ]);
    expect(classesOf(arrow.parentElement)).toEqual(['whitespace-nowrap']);
    expect(arrow.getAttribute('aria-hidden')).toBe('true');
    expect(classesOf(arrow)).toEqual(
      expect.arrayContaining([
        'ml-1.5',
        'inline-block',
        'font-mono',
        'font-normal',
        'text-muted-foreground',
      ]),
    );
  });
});

describe('a push and a pointer on a work row (index-home R-05 to R-07)', () => {
  it('has the box of the highlight below its text at all times, and fills it while it is pushed, with no transition', () => {
    renderEntry();
    const classes = classesOf(screen.getByRole('link'));
    expect(classes.filter((name) => name.includes('before:'))).toEqual([
      'before:absolute',
      'before:-inset-x-3',
      'before:inset-y-0',
      'before:-z-1',
      'before:rounded-row',
      'active:before:bg-muted',
    ]);
    expect(classes.filter((name) => name.includes('transition'))).toEqual([]);
  });

  it('moves its "↗" 2px right and 2px up in 200ms on --ease-out, only where motion is allowed, and no other part', () => {
    const container = renderEntry();
    const arrow = arrowOf(container);
    expect(classesOf(arrow)).toEqual(
      expect.arrayContaining([
        'duration-200',
        'ease-out',
        'motion-safe:transition-transform',
        'motion-safe:group-hover:translate-x-0.5',
        'motion-safe:group-hover:-translate-y-0.5',
      ]),
    );
    expect(
      Array.from(container.querySelectorAll('*')).filter(
        (element) =>
          element !== arrow &&
          classesOf(element).some((name) => name.includes('hover:')),
      ),
    ).toEqual([]);
  });
});

describe('a work row with no script (index-home R-15)', () => {
  it('holds its link, its capture and all its text in the HTML, with no style', () => {
    const html = renderToStaticMarkup(
      <WorkEntry study={studyOf(StudySlug.Ravel)} />,
    );
    expect(html).toContain('href="/work/ravel"');
    expect(html).toContain('ravel-small.webp');
    expect(html).toContain('ravel, my own product, 2026');
    expect(html).toContain(RAVEL_VALUE);
    expect(html).not.toMatch(/style=|\shidden[\s=>]/);
  });
});
