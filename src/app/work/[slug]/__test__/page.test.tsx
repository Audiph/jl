import { render, screen, within } from '@testing-library/react';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  classesOf,
  introClassesOf,
  isIntroClass,
} from '../../../../__test__/helpers/classes';
import {
  FRAME_CORNERS,
  SECTION_PADDING,
} from '../../../../__test__/helpers/look';
import { socialKeysOf } from '../../../../__test__/helpers/metadata';
import { ExportImages } from '../../../../__test__/helpers/images';
import { studyOf } from '../../../../__test__/helpers/studies';
import { ProfileUrl } from '../../../../content/profile';
import { StudySlug, StudyUrl } from '../../../../content/studies';
import { STUDY_BODIES } from '../../../../content/study-bodies';
import {
  CAPTURE_ALT,
  ContactText,
  LinkLabel,
  studyParts,
  StudyText,
  valueText,
  WORK_ENTRY_VALUES,
} from '../../../../copy';
import { MotionProvider } from '../../../../motion/motion-provider';
import { IntroClass } from '../../../../motion/settings';
import { Route } from '../../../../routes';
import { CONTACT_ADDRESS, CONTACT_MAILTO } from '../../../../site';
import StudyPage, {
  dynamicParams,
  generateMetadata,
  generateStaticParams,
} from '../page';

enum PageSection {
  Title = 0,
  Parts = 1,
  Next = 2,
  Contact = 3,
}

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
  return render(<>{page}</>, { wrapper: ExportImages }).container;
};

const htmlOf = async (slug: StudySlug): Promise<string> => {
  const page = await pageOf(slug);
  return renderToStaticMarkup(
    <ExportImages>
      <MotionProvider>{page}</MotionProvider>
    </ExportImages>,
  );
};

const sectionsOf = (container: HTMLElement): ReadonlyArray<HTMLElement> =>
  Array.from(container.children).filter(
    (child): child is HTMLElement => child instanceof HTMLElement,
  );

const sectionOf = (container: HTMLElement, section: PageSection): HTMLElement =>
  sectionsOf(container)[section] as HTMLElement;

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
      'How one e-commerce platform serves more than 40 brands, each with its own look.',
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

describe('the title block (R-03)', () => {
  it.each(SLUGS)(
    '%s has one h1 named by the full title, then the facts, the value of the work entry and the capture',
    async (slug) => {
      const container = await renderStudy(slug);
      const title = sectionOf(container, PageSection.Title);
      expect(screen.getAllByRole('heading', { level: 1 })).toEqual([
        screen.getByRole('heading', { level: 1, name: studyOf(slug).title }),
      ]);
      const heading = title.querySelector('h1');
      expect(heading?.textContent).toBe(studyOf(slug).title);
      expect(heading?.children).toHaveLength(0);
      expect(factsOf(title)).toEqual(FACTS[slug]);
      expect(title.querySelector(`.${IntroClass.Line}`)?.textContent).toBe(
        valueText(WORK_ENTRY_VALUES[slug]),
      );
      const images = title.querySelectorAll('img');
      expect(images).toHaveLength(1);
      expect([
        images[0]?.getAttribute('loading'),
        images[0]?.getAttribute('fetchpriority'),
        images[0]?.getAttribute('alt'),
      ]).toEqual(['eager', 'high', CAPTURE_ALT[slug]]);
      expect(images[0]?.getAttribute('src')).toMatch(
        new RegExp(`^/_next/static/media/${slug}\\.webp$`),
      );
    },
  );

  it('puts the h1, the facts and the line before the capture', async () => {
    const container = await renderStudy(StudySlug.Continue);
    const title = sectionOf(container, PageSection.Title);
    const order = ['h1', 'dl', `.${IntroClass.Line}`, 'img'].map((selector) =>
      Array.from(title.querySelectorAll('*')).indexOf(
        title.querySelector(selector) as Element,
      ),
    );
    expect(order).toEqual(order.toSorted((first, second) => first - second));
  });

  it('puts the capture in the frame with corners of 16px (look-home R-14)', async () => {
    const container = await renderStudy(StudySlug.Ravel);
    expect(classesOf(container.querySelector('img')?.parentElement)).toEqual(
      expect.arrayContaining([...FRAME_CORNERS]),
    );
  });

  it('gives the capture no hover scale', async () => {
    const container = await renderStudy(StudySlug.Ravel);
    expect(
      classesOf(container.querySelector('img')).filter((name) =>
        name.includes('scale'),
      ),
    ).toEqual([]);
  });
});

describe('the Site links (R-04)', () => {
  it('Continue: the link A live store to the store', async () => {
    const container = await renderStudy(StudySlug.Continue);
    const link = within(sectionOf(container, PageSection.Title)).getByRole(
      'link',
      { name: StudyText.LiveStore },
    );
    expect(link.getAttribute('href')).toBe(StudyUrl.Continue);
  });

  it('Mary’s Land Farm: the link it.maryslandfarm.com to the site', async () => {
    const container = await renderStudy(StudySlug.MarysLandFarm);
    const link = within(sectionOf(container, PageSection.Title)).getByRole(
      'link',
      { name: 'it.maryslandfarm.com' },
    );
    expect(link.getAttribute('href')).toBe(StudyUrl.MarysLandFarm);
  });

  it('ravel: no Site and no link in the title block', async () => {
    const container = await renderStudy(StudySlug.Ravel);
    const title = sectionOf(container, PageSection.Title);
    expect(within(title).queryAllByRole('link')).toEqual([]);
    expect(within(title).queryByText(StudyText.Site)).toBeNull();
  });
});

describe('the sections after the title block (R-05, R-06)', () => {
  it('the parts, Next study and the contact block each have the padding of a section of / and no hairline (look-home R-14)', async () => {
    const container = await renderStudy(StudySlug.Ravel);
    expect(
      [PageSection.Parts, PageSection.Next, PageSection.Contact].map(
        (section) => classesOf(sectionOf(container, section)),
      ),
    ).toEqual(
      [PageSection.Parts, PageSection.Next, PageSection.Contact].map(
        () => SECTION_PADDING,
      ),
    );
  });
});

describe('the parts (R-05)', () => {
  it.each(SLUGS)(
    '%s has its h2 headings in sequence, each with the paragraphs of STUDY_BODIES',
    async (slug) => {
      const container = await renderStudy(slug);
      const parts = sectionOf(container, PageSection.Parts);
      expect(
        Array.from(parts.querySelectorAll('h2')).map((heading) => [
          heading.textContent,
          ...Array.from(
            heading.parentElement?.querySelectorAll('p') ?? [],
            (paragraph) => paragraph.textContent,
          ),
        ]),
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
      SLUGS.map(
        async (slug) =>
          sectionOf(
            await renderStudy(slug),
            PageSection.Parts,
          ).querySelectorAll('h2').length,
      ),
    );
    expect(counts).toEqual([4, 3, 4]);
  });

  it('sets the first paragraph of the first part in text-body-lg and the others in text-body, at the measure', async () => {
    const container = await renderStudy(StudySlug.Continue);
    const paragraphs = Array.from(
      sectionOf(container, PageSection.Parts).querySelectorAll('p'),
    );
    expect(paragraphs.map((paragraph) => classesOf(paragraph))).toEqual(
      paragraphs.map((_paragraph, index) => [
        'mt-4',
        'max-w-prose',
        'text-pretty',
        index === 0 ? 'text-body-lg' : 'text-body',
      ]),
    );
  });

  it('the headings of the parts are plain h2 headings in text-heading', async () => {
    const container = await renderStudy(StudySlug.Ravel);
    const headings = Array.from(
      sectionOf(container, PageSection.Parts).querySelectorAll('h2'),
    );
    expect(headings.map((heading) => classesOf(heading))).toEqual(
      headings.map(() => ['text-heading', 'text-balance']),
    );
  });
});

describe('Next study and the contact block (R-06)', () => {
  it.each([
    [StudySlug.Continue, StudySlug.MarysLandFarm],
    [StudySlug.MarysLandFarm, StudySlug.Ravel],
    [StudySlug.Ravel, StudySlug.Continue],
  ])('%s links to %s by its title', async (slug, next) => {
    const container = await renderStudy(slug);
    const nav = within(sectionOf(container, PageSection.Next)).getByRole(
      'navigation',
      { name: StudyText.NextStudy },
    );
    const link = within(nav).getByRole('link');
    expect([link.textContent, link.getAttribute('href')]).toEqual([
      studyOf(next).title,
      `/work/${next}`,
    ]);
  });

  it('the contact block is a section with no id, with its heading, the mailto: link, the copy button and the three links', async () => {
    const container = await renderStudy(StudySlug.Ravel);
    const contact = sectionOf(container, PageSection.Contact);
    expect(sectionsOf(container)).toHaveLength(4);
    expect(contact.tagName).toBe('SECTION');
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
      [`${LinkLabel.GitHub}↗`, ProfileUrl.GitHub],
      [`${LinkLabel.LinkedIn}↗`, ProfileUrl.LinkedIn],
      [LinkLabel.Resume, Route.Resume],
    ]);
  });
});

describe('the study intro (R-07)', () => {
  it.each(SLUGS)(
    '%s holds intro-play in the server render, with no style that hides the title block',
    async (slug) => {
      const html = await htmlOf(slug);
      expect(html.match(/<section[^>]*>/)?.[0]).toContain(IntroClass.Play);
      expect(html).toContain(studyOf(slug).title);
    },
  );

  it.each(SLUGS)(
    '%s gives an intro class to the line alone, with no class of a word count: the title, the facts and the capture are at rest (look-foundation R-11)',
    async (slug) => {
      const container = await renderStudy(slug);
      const title = sectionOf(container, PageSection.Title);
      expect(introClassesOf(title)).toEqual([IntroClass.Play]);
      const intro = Array.from(title.querySelectorAll('*')).filter(
        (element) => introClassesOf(element).length > 0,
      );
      expect(intro.map((element) => element.textContent)).toEqual([
        valueText(WORK_ENTRY_VALUES[slug]),
      ]);
      expect(classesOf(intro[0])).toContain(IntroClass.Line);
    },
  );
});

describe('nothing else on a study page moves (R-08)', () => {
  it.each(SLUGS)(
    '%s holds the two intro classes of its block and its line, and no other',
    async (slug) => {
      const html = await htmlOf(slug);
      const classes = Array.from(
        new DOMParser()
          .parseFromString(html, 'text/html')
          .querySelectorAll('*'),
      ).flatMap((element) => classesOf(element));
      expect(classes.filter(isIntroClass)).toEqual([
        IntroClass.Play,
        IntroClass.Line,
      ]);
    },
  );

  it('the parts, the next study and the contact block have no intro class', async () => {
    const container = await renderStudy(StudySlug.Continue);
    expect(
      [PageSection.Parts, PageSection.Next, PageSection.Contact].flatMap(
        (section) =>
          Array.from(
            sectionOf(container, section).querySelectorAll('*'),
          ).flatMap((element) => introClassesOf(element)),
      ),
    ).toEqual([]);
  });
});
