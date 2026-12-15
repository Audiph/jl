import { render, screen } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { classesOf } from '../../__test__/helpers/classes';
import { FRAME_CORNERS } from '../../__test__/helpers/look';
import {
  ExportImages,
  NEXT_IMAGE_STYLE,
  styleAttributesOf,
} from '../../__test__/helpers/images';
import { STUDIES, StudySlug } from '../../content/studies';
import { Glyph, valueText, WORK_ENTRY_VALUES, workMetaLine } from '../../copy';
import { EntryPart, entryId, WorkEntry } from '../work-entry';

const CAPTURE_SIDE = '960';

const ravel = STUDIES.find((study) => study.slug === StudySlug.Ravel);
if (ravel === undefined) throw new Error('no ravel study');

const renderEntry = () =>
  render(
    <ol>
      <WorkEntry study={ravel} />
    </ol>,
    { wrapper: ExportImages },
  );

describe('a work entry (work R-01, R-02)', () => {
  it('is one link to /work/<slug>, named by its title and described by its meta line and its value', () => {
    renderEntry();
    const link = screen.getByRole('link', { name: ravel.title });
    expect(screen.getAllByRole('link')).toEqual([link]);
    expect(link.getAttribute('href')).toBe('/work/ravel');
    expect(link.getAttribute('aria-label')).toBeNull();
    expect(link.getAttribute('aria-describedby')).toBe(
      'work-ravel-meta work-ravel-value',
    );
    expect(document.getElementById('work-ravel-meta')?.textContent).toBe(
      workMetaLine(ravel),
    );
    expect(document.getElementById('work-ravel-value')?.textContent).toBe(
      valueText(WORK_ENTRY_VALUES[StudySlug.Ravel]),
    );
  });

  it('has an h3 title, the meta line, the dimension line with its value, and the arrow hidden from a screen reader', () => {
    const { container } = renderEntry();
    expect(
      screen.getByRole('heading', { level: 3, name: ravel.title }),
    ).toBeTruthy();
    const arrow = Array.from(container.querySelectorAll('span')).find(
      (span) => span.textContent === Glyph.Arrow,
    );
    expect(arrow?.getAttribute('aria-hidden')).toBe('true');
    expect(classesOf(arrow)).toContain('font-mono');
  });

  it('has the meta line in type-body and --muted-foreground, 8px below the title, and the line and the arrow 24px below it, 16px apart (look-home R-02)', () => {
    renderEntry();
    const meta = document.getElementById('work-ravel-meta');
    expect(classesOf(meta)).toEqual([
      'mt-2',
      'type-body',
      'text-muted-foreground',
    ]);
    expect(classesOf(meta?.nextElementSibling)).toEqual([
      'mt-6',
      'flex',
      'items-center',
      'gap-4',
    ]);
  });

  it('has the grid of an entry: 24px apart, and two columns 48px apart from md, centred', () => {
    renderEntry();
    expect(classesOf(screen.getByRole('link', { name: ravel.title }))).toEqual([
      'group',
      'grid',
      'gap-6',
      'md:grid-cols-2',
      'md:items-center',
      'md:gap-12',
    ]);
  });

  it('wraps its dimension line in the one div of InViewLine, with no class in the HTML (look-home R-07, I-01)', () => {
    const html = renderToStaticMarkup(
      <ExportImages>
        <ol>
          <WorkEntry study={ravel} />
        </ol>
      </ExportImages>,
    );
    expect(html).toMatch(/<div class="flex-1"><div><p class="flex/);
    expect(html).not.toMatch(/line-pending|line-play/);
  });

  it('makes its ids from the slug', () => {
    expect(
      Object.values(EntryPart).map((part) =>
        entryId(StudySlug.MarysLandFarm, part),
      ),
    ).toEqual([
      'work-marys-land-farm-title',
      'work-marys-land-farm-meta',
      'work-marys-land-farm-value',
    ]);
  });
});

describe('the capture of an entry (work R-05)', () => {
  it('is an img of 960 by 960 that loads only near the screen, with no alternative text, from our origin', () => {
    const { container } = renderEntry();
    const image = container.querySelector('img');
    expect(image?.getAttribute('width')).toBe(CAPTURE_SIDE);
    expect(image?.getAttribute('height')).toBe(CAPTURE_SIDE);
    expect(image?.getAttribute('loading')).toBe('lazy');
    expect(image?.getAttribute('alt')).toBe('');
    expect(image?.getAttribute('src')).toMatch(
      /^\/_next\/static\/media\/.*ravel\.webp$/,
    );
  });

  it('sits in a square frame with corners of 16px, which clips it in its own stacking context, and has the inset edge of black at 10% with the same corners on a layer above the image, so the hover scale does not cover it (look-home R-03)', () => {
    const { container } = renderEntry();
    const frame = container.querySelector('img')?.parentElement;
    expect(classesOf(frame)).toEqual(
      expect.arrayContaining([
        'relative',
        'aspect-square',
        'overflow-hidden',
        'after:pointer-events-none',
        'after:absolute',
        'after:inset-0',
        'after:outline-1',
        'after:-outline-offset-1',
        'after:outline-image-edge',
        ...FRAME_CORNERS,
      ]),
    );
    expect(
      classesOf(frame).filter((name) => name.startsWith('outline')),
    ).toEqual([]);
  });
});

describe('the hover of an entry (work R-06)', () => {
  it('scales the capture to 1.02 and moves the arrow 4px, in 200ms on --ease-out, only where the device can hover and motion is allowed', () => {
    const { container } = renderEntry();
    const image = container.querySelector('img');
    const arrow = Array.from(container.querySelectorAll('span')).find(
      (span) => span.textContent === Glyph.Arrow,
    );
    expect(classesOf(image)).toEqual(
      expect.arrayContaining([
        'motion-safe:transition-transform',
        'motion-safe:group-hover:scale-102',
        'duration-200',
        'ease-out',
      ]),
    );
    expect(classesOf(arrow)).toEqual(
      expect.arrayContaining([
        'motion-safe:transition-transform',
        'motion-safe:group-hover:translate-x-1',
        'duration-200',
        'ease-out',
      ]),
    );
  });

  it('moves neither the row nor the frame: the link and the frame have no hover class', () => {
    const { container } = renderEntry();
    const link = container.querySelector('a');
    const frame = container.querySelector('img')?.parentElement;
    [link, frame].forEach((element) =>
      expect(
        classesOf(element).filter((name) => name.includes('hover:')),
      ).toEqual([]),
    );
    expect(classesOf(link)).toContain('group');
  });
});

describe('a work entry is a plain list item', () => {
  it('is an li with no class and no attribute, around its one link', () => {
    const { container } = renderEntry();
    const item = container.querySelector('li');
    expect(item?.getAttributeNames()).toEqual([]);
    expect(
      Array.from(item?.children ?? []).map((child) => child.tagName),
    ).toEqual(['A']);
  });
});

describe('a work entry with no script (work R-11)', () => {
  it('holds its capture, its title, its meta line and its value at its end in the HTML, with no style that hides it', () => {
    const html = renderToStaticMarkup(
      <ExportImages>
        <ol>
          <WorkEntry study={ravel} />
        </ol>
      </ExportImages>,
    );
    expect(html).toContain('ravel.webp');
    expect(html).toContain(workMetaLine(ravel));
    expect(html).toContain(valueText(WORK_ENTRY_VALUES[StudySlug.Ravel]));
    expect(styleAttributesOf(html)).toEqual([NEXT_IMAGE_STYLE]);
    expect(html).not.toMatch(/\shidden[\s=>]/);
  });
});
