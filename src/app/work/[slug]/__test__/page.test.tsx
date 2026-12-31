import { render, screen, within } from '@testing-library/react';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  classesOf,
  classesOfAll,
  classListOf,
} from '../../../../__test__/helpers/classes';
import { styleAttributesOf } from '../../../../__test__/helpers/images';
import { socialKeysOf } from '../../../../__test__/helpers/metadata';
import { studyOf } from '../../../../__test__/helpers/studies';
import { SectionGap } from '../../../../components/page-section';
import { RowList } from '../../../../components/row-list';
import { WorkEntry } from '../../../../components/work-entry';
import { CONTINUE_BRAND_COUNT } from '../../../../content/measures';
import { ProfileUrl } from '../../../../content/profile';
import { StudySlug, StudyUrl } from '../../../../content/studies';
import { STUDY_BODIES } from '../../../../content/study-bodies';
import {
  CAPTURE_ALT,
  ContactText,
  Glyph,
  LinkLabel,
  studyParts,
  StudyText,
  valueText,
  WORK_ENTRY_VALUES,
  workMetaLine,
} from '../../../../copy';
import { Route } from '../../../../routes';
import { CONTACT_ADDRESS, CONTACT_MAILTO } from '../../../../site';
import StudyPage, {
  dynamicParams,
  generateMetadata,
  generateStaticParams,
} from '../page';

const FIRST_PART = 1;
const SECTIONS_AFTER_THE_PARTS = 2;
const CAPTURE_SIDE = '960';
const MOVING_CLASS = /^(?:intro|line|animate)-/;
const NOT_FOUND_DIGEST = 'NEXT_HTTP_ERROR_FALLBACK;404';

interface DigestError {
  readonly digest?: string;
}

const pageOf = (slug: string): Promise<ReactNode> =>
  StudyPage({ params: Promise.resolve({ slug }) });

const metadataOf = (slug: string): Promise<Metadata> =>
  generateMetadata({ params: Promise.resolve({ slug }) });

const renderStudy = async (slug: StudySlug): Promise<HTMLElement> => {
  const page = await pageOf(slug);
  return render(<>{page}</>).container;
};

const htmlOf = async (slug: StudySlug): Promise<string> =>
  renderToStaticMarkup(await pageOf(slug));

const sectionsOf = (container: HTMLElement): ReadonlyArray<HTMLElement> =>
  Array.from(container.children).filter(
    (child): child is HTMLElement => child instanceof HTMLElement,
  );

const topOf = (container: HTMLElement): HTMLElement =>
  sectionsOf(container)[0] as HTMLElement;

const headingOf = (section: Element): string | undefined =>
  section.querySelector('h1, h2')?.textContent;

const partsOf = (container: HTMLElement): ReadonlyArray<HTMLElement> =>
  sectionsOf(container).slice(FIRST_PART, -SECTIONS_AFTER_THE_PARTS);

const sectionNamed = (container: HTMLElement, name: string): HTMLElement =>
  sectionsOf(container).find(
    (section) => headingOf(section) === name,
  ) as HTMLElement;

const FACTS: Readonly<Record<StudySlug, ReadonlyArray<ReadonlyArray<string>>>> =
  {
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

const factsOf = (
  container: HTMLElement,
): ReadonlyArray<ReadonlyArray<string>> =>
  Array.from(container.querySelectorAll('dl > div')).map((pair) =>
    Array.from(pair.children).map((part) => part.textContent),
  );

const SLUGS = Object.values(StudySlug);

describe('the study routes (R-01, I-01)', () => {
  it('generateStaticParams gives the three slugs, in the sequence of STUDIES', () => {
    expect(generateStaticParams()).toEqual([
      { slug: 'continue' },
      { slug: 'marys-land-farm' },
      { slug: 'ravel' },
    ]);
  });

  it('allows no other slug: dynamicParams is false', () => {
    expect(dynamicParams).toBe(false);
  });
});

describe('an unknown slug (R-02)', () => {
  it('calls notFound() for x', async () => {
    const refused = await pageOf('x').then(
      () => undefined,
      (error: DigestError) => error,
    );
    expect(refused?.digest).toBe(NOT_FOUND_DIGEST);
  });

  it('calls notFound() for x in generateMetadata too', async () => {
    const refused = await metadataOf('x').then(
      () => undefined,
      (error: DigestError) => error,
    );
    expect(refused?.digest).toBe(NOT_FOUND_DIGEST);
  });
});

describe('the metadata of each study (launch-meta R-01 to R-03, I-01)', () => {
  it.each([
    [
      StudySlug.Continue,
      studyOf(StudySlug.Continue).title,
      `How one e-commerce platform serves ${CONTINUE_BRAND_COUNT}+ brands, each with its own look.`,
    ],
    [
      StudySlug.MarysLandFarm,
      'Farm visits, booked and checked in by QR code',
      'A booking and QR ticket app for Mary’s Land Farm, built at Tempo in 2026.',
    ],
    [
      StudySlug.Ravel,
      'A Discord music bot that keeps its queue through a restart',
      'ravel is my own Discord music bot: one player message, and a queue that is still there after a deploy.',
    ],
  ])(
    '%s has its title, its description and the canonical link of its address, and no openGraph or twitter',
    async (slug, title, description) => {
      const metadata = await metadataOf(slug);
      expect(metadata).toEqual({
        title,
        description,
        alternates: { canonical: `/work/${slug}` },
      });
      expect(socialKeysOf(metadata)).toEqual([]);
    },
  );
});

describe('the sequence of a study (index-pages R-01)', () => {
  it.each(SLUGS)(
    '%s has its title, its facts and its capture, then its parts, Next study and Write to me, each in a section of its own',
    async (slug) => {
      const container = await renderStudy(slug);
      expect(sectionsOf(container).map((section) => section.tagName)).toEqual(
        sectionsOf(container).map(() => 'SECTION'),
      );
      expect(sectionsOf(container).map(headingOf)).toEqual([
        studyOf(slug).title,
        ...studyParts(STUDY_BODIES[slug]).map((part) => part.heading),
        StudyText.NextStudy,
        ContactText.Heading,
      ]);
      expect(
        Array.from(
          topOf(container).firstElementChild?.children ?? [],
          (part) => part.tagName,
        ),
      ).toEqual(['H1', 'DL', 'IMG']);
    },
  );

  it.each(SLUGS)(
    '%s has one h1, the full title, and no dimension line: the value of its row on / is not on its page (I-05)',
    async (slug) => {
      const container = await renderStudy(slug);
      expect(screen.getAllByRole('heading', { level: 1 })).toEqual([
        screen.getByRole('heading', { level: 1, name: studyOf(slug).title }),
      ]);
      expect(topOf(container).textContent).toBe(
        [studyOf(slug).title, ...FACTS[slug].flat()].join(''),
      );
      expect(
        screen.queryByText(valueText(WORK_ENTRY_VALUES[slug]), {
          selector: '.type-value',
        }),
      ).toBeNull();
    },
  );

  it.each(SLUGS)('%s has the facts of its study (R-04)', async (slug) => {
    expect(factsOf(await renderStudy(slug))).toEqual(FACTS[slug]);
  });
});

describe('the Site links (R-04)', () => {
  it.each([
    [StudySlug.Continue, StudyText.LiveStore, StudyUrl.Continue],
    [StudySlug.MarysLandFarm, 'it.maryslandfarm.com', StudyUrl.MarysLandFarm],
  ])('%s: the link %s to the site', async (slug, name, address) => {
    const container = await renderStudy(slug);
    const link = within(topOf(container)).getByRole('link', { name });
    expect(link.getAttribute('href')).toBe(address);
  });

  it('ravel: no Site and no link above the parts', async () => {
    const top = topOf(await renderStudy(StudySlug.Ravel));
    expect(within(top).queryAllByRole('link')).toEqual([]);
    expect(within(top).queryByText(StudyText.Site)).toBeNull();
  });
});

describe('the capture (index-pages R-03)', () => {
  it.each(SLUGS)(
    '%s is a plain img of its large file, with its text alternative, and loads before the other pictures',
    async (slug) => {
      const images = topOf(await renderStudy(slug)).querySelectorAll('img');
      expect(images).toHaveLength(1);
      expect(
        ['src', 'width', 'height', 'alt', 'fetchpriority', 'loading'].map(
          (name) => images[0]?.getAttribute(name),
        ),
      ).toEqual([
        `/_next/static/media/${slug}.webp`,
        CAPTURE_SIDE,
        CAPTURE_SIDE,
        CAPTURE_ALT[slug],
        'high',
        null,
      ]);
    },
  );

  it('is a square at the full width of the column, 24px below the facts, with a corner of 14px and an inset edge of 1px in --border', async () => {
    const container = await renderStudy(StudySlug.Ravel);
    expect(classesOf(topOf(container).querySelector('img'))).toEqual([
      'mt-6',
      'aspect-square',
      'w-full',
      'rounded-box',
      'outline-1',
      '-outline-offset-1',
      'outline-border',
    ]);
  });
});

describe('the look of a study (index-pages R-04, R-25, R-26)', () => {
  it('starts 40px below the top row, in the column, with the title at weight 500', async () => {
    const top = topOf(await renderStudy(StudySlug.Continue));
    expect(classesOf(top)).toEqual(['pt-10']);
    expect(classesOf(top.firstElementChild)).toContain('max-w-column');
    expect(classesOf(top.querySelector('h1'))).toEqual([
      'font-medium',
      'text-pretty',
    ]);
  });

  it.each(SLUGS)(
    '%s has the usual distance above the first part, Next study and Write to me, and the distance of a part above each other part',
    async (slug) => {
      const container = await renderStudy(slug);
      const [first, ...others] = partsOf(container);
      expect(classesOf(first)).toEqual(classListOf(SectionGap.Section));
      expect(others.length).toBeGreaterThan(0);
      expect(others.map((part) => classesOf(part))).toEqual(
        others.map(() => classListOf(SectionGap.Part)),
      );
      expect(
        [StudyText.NextStudy, ContactText.Heading].map((name) =>
          classesOf(sectionNamed(container, name)),
        ),
      ).toEqual([
        classListOf(SectionGap.Section),
        classListOf(SectionGap.Section),
      ]);
    },
  );

  it.each(SLUGS)(
    '%s has each paragraph of a part at the measure, and each heading at weight 500',
    async (slug) => {
      const parts = partsOf(await renderStudy(slug));
      expect(
        parts.flatMap((part) => classesOfAll(part, 'p').map(String)),
      ).toEqual(
        parts.flatMap((part) =>
          Array.from(part.querySelectorAll('p'), () =>
            String(['max-w-measure', 'text-pretty']),
          ),
        ),
      );
      expect(
        parts.map((part) =>
          classesOf(part.querySelector('h2')).includes('font-medium'),
        ),
      ).toEqual(parts.map(() => true));
    },
  );
});

describe('the parts (R-05)', () => {
  it.each(SLUGS)(
    '%s has its h2 headings in sequence, each with the paragraphs of STUDY_BODIES',
    async (slug) => {
      expect(
        partsOf(await renderStudy(slug)).map((part) =>
          Array.from(
            part.querySelectorAll('h2, p'),
            (text) => text.textContent,
          ),
        ),
      ).toEqual(
        studyParts(STUDY_BODIES[slug]).map((part) => [
          part.heading,
          ...part.paragraphs,
        ]),
      );
    },
  );

  it('Mary’s Land Farm has three parts and no The decision; the others have four', async () => {
    const counts = await Promise.all(
      SLUGS.map(async (slug) => partsOf(await renderStudy(slug)).length),
    );
    expect(counts).toEqual([4, 3, 4]);
  });
});

describe('Next study (index-pages R-05, R-11)', () => {
  it.each([
    [StudySlug.Continue, StudySlug.MarysLandFarm],
    [StudySlug.MarysLandFarm, StudySlug.Ravel],
    [StudySlug.Ravel, StudySlug.Continue],
  ])(
    '%s goes to %s with one Work row, the same as on /: the small capture, the title, the meta line and the value',
    async (slug, next) => {
      const section = sectionNamed(
        await renderStudy(slug),
        StudyText.NextStudy,
      );
      const link = within(section).getByRole('link');
      expect(link.getAttribute('href')).toBe(`/work/${next}`);
      expect(
        Array.from(link.querySelectorAll('h3, p'), (part) => part.textContent),
      ).toEqual([
        `${studyOf(next).title}${Glyph.ExternalLink}`,
        workMetaLine(studyOf(next)),
        valueText(WORK_ENTRY_VALUES[next]),
      ]);
      const { container: row } = render(
        <RowList>
          <WorkEntry study={studyOf(next)} />
        </RowList>,
      );
      expect(section.querySelector('h2 + div')?.innerHTML).toBe(row.innerHTML);
    },
  );
});

describe('the contact block of a study (R-06)', () => {
  it.each(SLUGS)(
    '%s has the contact block of /, in a section with no id, with its heading, the mailto: link, the copy button and the three links (index-home R-11)',
    async (slug) => {
      const contact = sectionNamed(
        await renderStudy(slug),
        ContactText.Heading,
      );
      expect(contact.id).toBe('');
      expect(
        within(contact).getByRole('heading', {
          level: 2,
          name: ContactText.Heading,
        }),
      ).toBeTruthy();
      expect(within(contact).getByText(ContactText.Body)).toBeTruthy();
      expect(within(contact).getAllByRole('button')).toHaveLength(1);
      expect(
        within(contact)
          .getAllByRole('link')
          .map((link) => [link.textContent, link.getAttribute('href')]),
      ).toEqual([
        [CONTACT_ADDRESS, CONTACT_MAILTO],
        [LinkLabel.Resume, Route.Resume],
        [`${LinkLabel.GitHub}↗`, ProfileUrl.GitHub],
        [`${LinkLabel.LinkedIn}↗`, ProfileUrl.LinkedIn],
      ]);
    },
  );
});

describe('nothing on a study moves on a load (index-pages R-15)', () => {
  it.each(SLUGS)(
    '%s has no class that moves a part and no style in the HTML of the server, and shows its title and its picture there',
    async (slug) => {
      const html = await htmlOf(slug);
      const page = new DOMParser().parseFromString(html, 'text/html');
      expect(
        Array.from(page.querySelectorAll('*'))
          .flatMap((element) => classesOf(element))
          .filter((name) => MOVING_CLASS.test(name)),
      ).toEqual([]);
      expect(styleAttributesOf(html)).toEqual([]);
      expect(page.querySelector('h1')?.textContent).toBe(studyOf(slug).title);
      expect(page.querySelectorAll('img')).toHaveLength(2);
    },
  );
});
