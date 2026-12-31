import { render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  classesOf,
  classesOfAll,
  introClassesOf,
  isIntroClass,
} from '../../__test__/helpers/classes';
import { HERO_BODY } from '../../__test__/helpers/hero';
import { styleAttributesOf } from '../../__test__/helpers/images';
import { socialKeysOf } from '../../__test__/helpers/metadata';
import { renderToStaticMarkup } from 'react-dom/server';
import { CONTINUE_BRAND_COUNT, RAVEL_MEASURES } from '../../content/measures';
import { ProfileUrl } from '../../content/profile';
import { ROLES } from '../../content/roles';
import { STUDIES } from '../../content/studies';
import {
  ContactText,
  ExperienceText,
  Glyph,
  HeroText,
  HowIWorkText,
  LabText,
  LinkLabel,
  testingLine,
  valueText,
  WORK_ENTRY_VALUES,
  WorkText,
  workMetaLine,
} from '../../copy';
import { formatCount } from '../../format';
import { IntroClass } from '../../motion/settings';
import { FOCUS_TARGET_CLASS, FOCUS_TARGET_TAB_INDEX } from '../../focus';
import { Route, SectionId, sectionHeadingId } from '../../routes';
import { CONTACT_ADDRESS, CONTACT_MAILTO } from '../../site';
import HomePage, { metadata } from '../page';

const introOf = (container: HTMLElement): Element | null =>
  container.firstElementChild;

const ANIMATED_CLASS = /^(intro|line|hover|animate|transition)-/;

describe('the intro of the home page (index-foundation R-09, I-07)', () => {
  it('has the statement, the body, the button to the contact address and the link to the résumé', () => {
    const { container } = render(<HomePage />);
    const intro = introOf(container) as HTMLElement;
    expect(intro.tagName).toBe('SECTION');
    expect(
      Array.from(intro.querySelectorAll('p')).map((part) => part.textContent),
    ).toEqual([HeroText.Headline, HERO_BODY]);
    expect(
      within(intro)
        .getAllByRole('link')
        .map((link) => [link.textContent, link.getAttribute('href')]),
    ).toEqual([
      [LinkLabel.WriteToMe, `mailto:${CONTACT_ADDRESS}`],
      [LinkLabel.ReadResume, Route.Resume],
    ]);
  });

  it('has no h1 on the page: the top row of the layout gives the one of /', () => {
    const { container } = render(<HomePage />);
    expect(container.querySelectorAll('h1')).toHaveLength(0);
    expect(introOf(container)?.querySelector('h1, h2, h3')).toBeNull();
  });

  it('starts 40px below the top row, in the column', () => {
    const { container } = render(<HomePage />);
    expect(classesOf(introOf(container))).toEqual(['pt-10']);
    expect(classesOf(introOf(container)?.firstElementChild)).toContain(
      'max-w-column',
    );
  });

  it('has the statement at weight 500, the body 12px below it in the quiet colour, each at the measure, and the actions 24px below, 20px apart, which do not print (index-home R-14)', () => {
    const { container } = render(<HomePage />);
    const parts = Array.from(
      introOf(container)?.firstElementChild?.children ?? [],
    );
    expect(parts.map((part) => part.tagName)).toEqual(['P', 'P', 'DIV']);
    expect(parts.map(classesOf)).toEqual([
      ['max-w-measure', 'font-medium', 'text-pretty'],
      ['mt-3', 'max-w-measure', 'text-pretty', 'text-muted-foreground'],
      [
        'mt-6',
        'flex',
        'flex-wrap',
        'items-center',
        'gap-5',
        'text-muted-foreground',
        'print:hidden',
      ],
    ]);
  });

  it('has no dimension line and no class that moves a part on a load, in the HTML of the server too', () => {
    const { container } = render(<HomePage />);
    const intro = introOf(container);
    expect(intro?.textContent).not.toContain('words');
    expect(intro?.querySelectorAll('span[aria-hidden]')).toHaveLength(0);
    expect(
      classesOfAll(intro, ':not(a)')
        .flat()
        .filter((name) => ANIMATED_CLASS.test(name)),
    ).toEqual([]);
    expect(renderToStaticMarkup(<HomePage />)).not.toContain(IntroClass.Play);
  });

  it('sets its own canonical link, the root of the canonical address (R-03 of deploy)', () => {
    expect(metadata.alternates?.canonical).toBe('/');
  });
});

describe('the metadata of the home page (launch-meta R-01, R-02, I-01)', () => {
  it('has the title "Jeff Lagarde, full stack engineer", with no template', () => {
    expect(metadata.title).toEqual({
      absolute: 'Jeff Lagarde, full stack engineer',
    });
  });

  it('has the description of the Pages table, with the years of the build month', () => {
    expect(metadata.description).toBe(
      'I build web products from the database schema to the last hover state. Five years of production TypeScript, three of them for remote teams.',
    );
  });

  it('sets no openGraph and no twitter, so the tags of the layout and the share image stay', () => {
    expect(socialKeysOf(metadata)).toEqual([]);
  });
});

describe('the body of the intro, built from the content (R-01)', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('has the words of main with the build month 2026-12', () => {
    const { container } = render(<HomePage />);
    const body = screen.getByText(HERO_BODY);
    expect(body.tagName).toBe('P');
    expect(introOf(container)?.contains(body)).toBe(true);
  });

  it('counts the years to the build month: six in August 2027 (R-02)', () => {
    vi.stubEnv('BUILD_MONTH', '2027-08');
    render(<HomePage />);
    expect(
      screen.getByText(HERO_BODY.replace('Five years', 'Six years')),
    ).toBeTruthy();
  });

  it('counts the years abroad to the build month: four in December 2027', () => {
    vi.stubEnv('BUILD_MONTH', '2027-12');
    render(<HomePage />);
    expect(
      screen.getByText(
        HERO_BODY.replace('Five years', 'Six years').replace(
          'three of them',
          'four of them',
        ),
      ),
    ).toBeTruthy();
  });

  it('counts the two years of the description to the build month: six and four in December 2027', async () => {
    vi.stubEnv('BUILD_MONTH', '2027-12');
    vi.resetModules();
    const { metadata: later } = await import('../page');
    vi.resetModules();
    expect(later.description).toBe(
      'I build web products from the database schema to the last hover state. Six years of production TypeScript, four of them for remote teams.',
    );
  });

  it('stops when the build month is missing, and shows no count (R-09)', () => {
    vi.stubEnv('BUILD_MONTH', undefined);
    expect(() => render(<HomePage />)).toThrow('BUILD_MONTH');
  });
});

describe('the Work section (motion-foundation R-15)', () => {
  it('follows the intro, with id="work", the heading Work and the body of the Copy table', () => {
    const { container } = render(<HomePage />);
    const work = document.getElementById(SectionId.Work);
    expect(work?.tagName).toBe('SECTION');
    expect(container.firstElementChild?.nextElementSibling).toBe(work);
    expect(
      screen.getByRole('heading', { level: 2, name: WorkText.Heading }),
    ).toBeTruthy();
    expect(work?.querySelector('p')?.textContent).toBe(WorkText.Body);
  });

  it('is where the header link Work goes', () => {
    expect(Route.Work).toBe(`/#${SectionId.Work}`);
  });
});

describe('the sections that a header link goes to (Next 34, backlog item 27 (c))', () => {
  it.each([SectionId.Work, SectionId.Lab, SectionId.Contact])(
    'section#%s can take the focus of a script, is not in the tab order, draws no outline when it has it, and is named by its heading',
    (id) => {
      render(<HomePage />);
      const section = document.getElementById(id);
      expect(section?.tagName).toBe('SECTION');
      expect(section?.getAttribute('tabindex')).toBe(
        String(FOCUS_TARGET_TAB_INDEX),
      );
      expect(FOCUS_TARGET_TAB_INDEX).toBeLessThan(0);
      expect(classesOf(section)).toContain(FOCUS_TARGET_CLASS);
      const heading = document.getElementById(sectionHeadingId(id));
      expect(heading?.tagName).toBe('H2');
      expect(section?.contains(heading ?? null)).toBe(true);
      expect(section?.getAttribute('aria-labelledby')).toBe(heading?.id);
      expect(FOCUS_TARGET_CLASS).toBe('focus:outline-none');
    },
  );

  it('names the three sections Work, Lab and Write to me (index-lab R-01)', () => {
    render(<HomePage />);
    expect(
      screen
        .getAllByRole('region')
        .map((region) => region.getAttribute('aria-labelledby')),
    ).toEqual([
      sectionHeadingId(SectionId.Work),
      sectionHeadingId(SectionId.Lab),
      sectionHeadingId(SectionId.Contact),
    ]);
    expect(screen.getByRole('region', { name: WorkText.Heading })).toBeTruthy();
    expect(screen.getByRole('region', { name: LabText.Heading })).toBeTruthy();
    expect(
      screen.getByRole('region', { name: ContactText.Heading }),
    ).toBeTruthy();
  });

  it('no other section can take the focus', () => {
    const { container } = render(<HomePage />);
    expect(
      sectionsOf(container)
        .filter((section) => section.hasAttribute('tabindex'))
        .map((section) => section.id),
    ).toEqual([SectionId.Work, SectionId.Lab, SectionId.Contact]);
  });
});

describe('the home page with no script (motion-foundation R-11)', () => {
  it('holds the five sections with their text, their pictures and their links in the HTML, with no style and nothing hidden (index-home R-15)', () => {
    const html = renderToStaticMarkup(<HomePage />);
    expect(html).toContain(WorkText.Body);
    expect(html).toContain(`id="${SectionId.Work}"`);
    expect(html.match(/<h2[^>]*>.*?<\/h2>/)?.[0]).toContain(WorkText.Heading);
    expect(html).toContain(LabText.Body);
    expect(html).toContain(HowIWorkText.Spec);
    expect(html).toContain(ExperienceText.Note);
    expect(html).toContain(ContactText.Body);
    expect(html.match(/<img /g)).toHaveLength(STUDIES.length);
    expect(styleAttributesOf(html)).toEqual([]);
    expect(html).not.toMatch(/\shidden[\s=>]/);
  });
});

enum HomeSection {
  Intro = 0,
  Work = 1,
  Lab = 2,
  HowIWork = 3,
  Experience = 4,
  Contact = 5,
}

const SECTION_COUNT = 6;
const SECTION_GAP: ReadonlyArray<string> = ['mt-14', 'sm:mt-18', 'print:mt-8'];
const BUILT_LOOK_CLASS =
  /^(?:(?:md:|lg:)?py-(?:20|28|36)|type-(?:title|heading|lead|label)|max-w-(?:lead|body)|line-rule|after:.*)$/;

const sectionsOf = (container: HTMLElement): ReadonlyArray<HTMLElement> =>
  Array.from(container.children).filter(
    (child): child is HTMLElement => child instanceof HTMLElement,
  );

const renderSection = (section: HomeSection): HTMLElement => {
  const { container } = render(<HomePage />);
  return sectionsOf(container)[section] as HTMLElement;
};

describe('no part of the home page plays with the first screen (index-foundation R-09)', () => {
  it('no element has a class of the intro of a study', () => {
    const { container } = render(<HomePage />);
    expect(
      Array.from(container.querySelectorAll('*')).flatMap(introClassesOf),
    ).toEqual([]);
  });

  it('every intro class starts with the prefix that this check reads', () => {
    expect(Object.values(IntroClass).filter(isIntroClass)).toEqual(
      Object.values(IntroClass),
    );
  });
});

describe('the rows of the Work section (index-home R-01, R-02)', () => {
  it('are three items of an ol after the body, in the sequence of STUDIES, each one link with the small capture, the title, the meta line and the value', () => {
    const work = renderSection(HomeSection.Work);
    const list = within(work).getByRole('list');
    expect(list.tagName).toBe('OL');
    expect(classesOf(work.querySelector('p'))).toEqual([
      'mb-4',
      'max-w-measure',
      'text-pretty',
    ]);
    expect(
      Array.from(list.children, (item) => [
        item.tagName,
        Array.from(item.querySelectorAll('a'), (link) =>
          link.getAttribute('href'),
        ),
        item.querySelector('img')?.getAttribute('src'),
        item.querySelector('h3')?.textContent,
        Array.from(item.querySelectorAll('p'), (part) => part.textContent),
      ]),
    ).toEqual(
      STUDIES.map((study) => [
        'LI',
        [`/work/${study.slug}`],
        `/_next/static/media/${study.slug}-small.webp`,
        `${study.title}${Glyph.ExternalLink}`,
        [workMetaLine(study), valueText(WORK_ENTRY_VALUES[study.slug])],
      ]),
    );
    expect(STUDIES.map((study) => study.slug)).toEqual([
      'continue',
      'marys-land-farm',
      'ravel',
    ]);
  });

  it('holds the two counts of the content in the HTML, before any script', () => {
    const html = renderToStaticMarkup(<HomePage />);
    expect(html).toContain(`${CONTINUE_BRAND_COUNT}+ brands`);
    expect(html).toContain(`${formatCount(RAVEL_MEASURES.tests)} tests`);
  });
});

const ROLE_ROWS: ReadonlyArray<ReadonlyArray<string>> = [
  [
    'Senior Software Engineer',
    'Continue Technologies, London, remote',
    'Oct 2024 to now',
  ],
  ['Full Stack Software Engineer', 'Tempo, US, remote', 'Apr to Jun 2026'],
  [
    'Frontend Software Engineer',
    'Objective Labs, Bulgaria, remote',
    'Aug to Oct 2025',
  ],
  [
    'Full Stack Software Engineer',
    'Amaze Communications, Australia, remote',
    'Dec 2023 to Jul 2025',
  ],
  [
    'Full Stack Developer',
    'Umbra Digital, Philippines',
    'May 2024 to Jan 2025',
  ],
  ['Full Stack Developer', 'Koitecc Solutions, US, remote', 'Apr to Sep 2024'],
  [
    'Associate Full Stack Software Engineer',
    'Manulife, Philippines',
    'Aug 2021 to Aug 2023',
  ],
  ['Desktop Engineer', 'Teleperformance, Philippines', 'Jun 2019 to Jun 2021'],
];

describe('the sections of the home page (index-home R-20, index-lab R-02, R-21, R-32)', () => {
  it('are Work, Lab, How I work, Experience and Write to me after the intro, each with 72px above it, 56px below sm, and no padding and no hairline', () => {
    const { container } = render(<HomePage />);
    const sections = sectionsOf(container);
    expect(sections).toHaveLength(SECTION_COUNT);
    expect(
      sections
        .slice(HomeSection.Work)
        .map((section) => [
          section.tagName,
          section.querySelector('h2')?.textContent,
          classesOf(section),
        ]),
    ).toEqual([
      ['SECTION', 'Work', [...SECTION_GAP, FOCUS_TARGET_CLASS]],
      ['SECTION', 'Lab', [...SECTION_GAP, 'print:hidden', FOCUS_TARGET_CLASS]],
      ['SECTION', 'How I work', SECTION_GAP],
      ['SECTION', 'Experience', SECTION_GAP],
      ['SECTION', 'Write to me', [...SECTION_GAP, FOCUS_TARGET_CLASS]],
    ]);
  });

  it('no part has a class of the built look', () => {
    const { container } = render(<HomePage />);
    expect(
      classesOfAll(container, '*')
        .flat()
        .filter((name) => BUILT_LOOK_CLASS.test(name)),
    ).toEqual([]);
  });
});

describe('How I work (index-home R-09)', () => {
  it('has its heading and its four lines in sequence, each with 10px above and below, and no photograph', () => {
    const section = renderSection(HomeSection.HowIWork);
    expect(
      within(section).getByRole('heading', {
        level: 2,
        name: HowIWorkText.Heading,
      }),
    ).toBeTruthy();
    expect(section.querySelectorAll('img')).toHaveLength(0);
    const list = within(section).getByRole('list');
    expect(list.tagName).toBe('UL');
    expect(
      Array.from(list.children, (item) => [item.textContent, classesOf(item)]),
    ).toEqual(
      [
        'I write the spec before the code. Every feature of ravel has one, with the checks that say it’s done.',
        testingLine(RAVEL_MEASURES),
        'My hours are flexible. I set them to overlap with your team’s day.',
        'I use Claude Code every day, under written conventions and a review step it can’t skip.',
      ].map((line) => [line, ['py-2.5']]),
    );
  });

  it('has no highlight', () => {
    const section = renderSection(HomeSection.HowIWork);
    expect(section.querySelector('.row-highlight')).toBeNull();
  });
});

describe('Experience (index-home R-10)', () => {
  it('has its heading, the note, the eight roles in the sequence of ROLES, each with its title, its company with its location, and its months, and 16px below them the link to the full résumé', () => {
    const section = renderSection(HomeSection.Experience);
    expect(
      within(section).getByRole('heading', {
        level: 2,
        name: ExperienceText.Heading,
      }),
    ).toBeTruthy();
    expect(classesOf(within(section).getByText(ExperienceText.Note))).toEqual([
      'mb-4',
      'max-w-measure',
      'text-pretty',
    ]);
    const list = within(section).getByRole('list');
    expect(
      Array.from(list.children, (item) =>
        Array.from(item.querySelectorAll('h3, p'), (part) => part.textContent),
      ),
    ).toEqual(ROLE_ROWS);
    const link = within(section).getByRole('link', {
      name: ExperienceText.FullResume,
    });
    expect(link.getAttribute('href')).toBe(Route.Resume);
    expect(classesOf(link.parentElement)).toEqual(['mt-4']);
    expect(list.parentElement?.nextElementSibling).toBe(link.parentElement);
  });

  it('the HTML of the page has no text on what a role built, and no count of the roles', () => {
    const html = renderToStaticMarkup(<HomePage />);
    const text = new DOMParser().parseFromString(html, 'text/html').body
      .textContent;
    expect(ROLES.filter((role) => text?.includes(role.line))).toEqual([]);
    expect(text).not.toContain('8 roles');
  });
});

describe('Write to me (index-home R-11)', () => {
  it('has the id contact, the heading, the body, the address as a mailto: link, the copy button, then Résumé, GitHub and LinkedIn', () => {
    const section = renderSection(HomeSection.Contact);
    expect(section.id).toBe('contact');
    expect(
      within(section).getByRole('heading', {
        level: 2,
        name: ContactText.Heading,
      }),
    ).toBeTruthy();
    expect(within(section).getByText(ContactText.Body).tagName).toBe('P');
    expect(within(section).getAllByRole('button')).toHaveLength(1);
    expect(
      within(section)
        .getAllByRole('link')
        .map((link) => [link.textContent, link.getAttribute('href')]),
    ).toEqual([
      [CONTACT_ADDRESS, CONTACT_MAILTO],
      [LinkLabel.Resume, Route.Resume],
      [`${LinkLabel.GitHub}↗`, ProfileUrl.GitHub],
      [`${LinkLabel.LinkedIn}↗`, ProfileUrl.LinkedIn],
    ]);
  });
});

const addressLinksOutsideButtons = (html: string): ReadonlyArray<string> =>
  Array.from(
    new DOMParser()
      .parseFromString(html, 'text/html')
      .querySelectorAll(`a[href="${CONTACT_MAILTO}"]`),
  )
    .filter(
      (link) =>
        link.closest('button') === null && link.textContent === CONTACT_ADDRESS,
    )
    .map((link) => link.closest('section')?.id ?? '');

describe('the address in the HTML (home-sections I-03, R-10, R-15)', () => {
  it('the server render holds the address as text and as the href of a mailto: link, outside the copy button, in Contact', () => {
    const html = renderToStaticMarkup(<HomePage />);
    expect(addressLinksOutsideButtons(html)).toEqual([SectionId.Contact]);
  });

  it('a page with the address only in a button fails the check', () => {
    expect(
      addressLinksOutsideButtons(
        `<section id="contact"><button><a href="${CONTACT_MAILTO}">${CONTACT_ADDRESS}</a></button></section>`,
      ),
    ).toEqual([]);
  });

  it('the server render hides the copy button', () => {
    const page = new DOMParser().parseFromString(
      renderToStaticMarkup(<HomePage />),
      'text/html',
    );
    expect(
      classesOf(
        page.getElementById(SectionId.Contact)?.querySelector('button'),
      ),
    ).toContain('invisible');
  });
});
