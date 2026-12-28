import { render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  classesOf,
  classListOf,
  introClassesOf,
  isIntroClass,
} from '../../__test__/helpers/classes';
import { HERO_BODY } from '../../__test__/helpers/hero';
import {
  FRAME_CORNERS,
  LEAD_TEXT,
  SECTION_PADDING,
} from '../../__test__/helpers/look';
import {
  ExportImages,
  NEXT_IMAGE_STYLE,
  styleAttributesOf,
} from '../../__test__/helpers/images';
import { socialKeysOf } from '../../__test__/helpers/metadata';
import { renderToStaticMarkup } from 'react-dom/server';
import { CONTINUE_BRAND_COUNT, RAVEL_MEASURES } from '../../content/measures';
import { ProfileUrl } from '../../content/profile';
import { ROLES } from '../../content/roles';
import { STUDIES } from '../../content/studies';
import {
  ContactText,
  ExperienceText,
  HeroText,
  HowIWorkText,
  LinkLabel,
  testingLine,
  valueText,
  WORK_ENTRY_VALUES,
  WorkText,
  workMetaLine,
} from '../../copy';
import { FIRST_SCREEN_BAND } from '../../components/section-band';
import { IntroClass } from '../../motion/settings';
import { FOCUS_TARGET_CLASS, FOCUS_TARGET_TAB_INDEX } from '../../focus';
import { Route, SectionId, sectionHeadingId } from '../../routes';
import { CONTACT_ADDRESS, CONTACT_MAILTO } from '../../site';
import HomePage, { metadata } from '../page';

const SHORT_HEADLINE = 'Three plain words';
const heroOf = (container: HTMLElement): Element | null =>
  container.firstElementChild;

const HERO_HTML = /^<section[^>]*intro-play[\s\S]*?<\/section>/;

describe('the hero of the home page (R-06)', () => {
  it('has one H1, named by the headline (hero R-07)', () => {
    render(<HomePage />);
    expect(screen.getAllByRole('heading', { level: 1 })).toEqual([
      screen.getByRole('heading', { level: 1, name: HeroText.Headline }),
    ]);
  });

  it('measures the headline with a dimension line: 13 words', () => {
    render(<HomePage />);
    expect(screen.getByText('13 words')).toBeTruthy();
  });

  it('has the body, then the button to the contact address and the link to the résumé', () => {
    const { container } = render(<HomePage />);
    expect(screen.getByText(HERO_BODY)).toBeTruthy();
    expect(
      within(heroOf(container) as HTMLElement)
        .getAllByRole('link')
        .map((link) => [link.textContent, link.getAttribute('href')]),
    ).toEqual([
      [LinkLabel.WriteToMe, `mailto:${CONTACT_ADDRESS}`],
      [LinkLabel.ReadResume, Route.Resume],
    ]);
  });

  it('has the padding of a first screen, and no minimum height (look-foundation R-10, D3, look-pages I-03)', () => {
    const { container } = render(<HomePage />);
    const classes = classesOf(container.firstElementChild);
    expect(classes).toEqual(
      expect.arrayContaining([...classListOf(FIRST_SCREEN_BAND)]),
    );
    expect(classes.filter((name) => name.includes('min-h'))).toEqual([]);
  });

  it('holds the headline, then the line 32px below, the text 40px below, and the actions 32px below, 32px apart and 8px apart when they wrap (look-foundation R-10)', () => {
    const { container } = render(<HomePage />);
    const parts = Array.from(
      heroOf(container)?.firstElementChild?.children ?? [],
    );
    expect(parts.map((part) => part.tagName)).toEqual([
      'H1',
      'DIV',
      'P',
      'DIV',
    ]);
    expect(classesOf(parts[0])).toEqual(['type-display', 'text-balance']);
    expect(classesOf(parts[1])).toEqual(['mt-8', IntroClass.Line]);
    expect(classesOf(parts[2])).toEqual([
      'mt-10',
      'max-w-lead',
      'type-lead',
      'text-pretty',
      'text-muted-foreground',
    ]);
    expect(classesOf(parts[3])).toEqual(
      expect.arrayContaining(['mt-8', 'flex-wrap', 'gap-x-8', 'gap-y-2']),
    );
  });

  it('moves only the line and the hover line from the first paint (look-foundation R-10)', () => {
    const { container } = render(<HomePage />);
    expect(
      Array.from(heroOf(container)?.querySelectorAll('*') ?? [])
        .filter((element) => introClassesOf(element).length > 0)
        .map((element) => element.textContent),
    ).toEqual([HeroText.HoverValue, '13 words']);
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

describe('the hero body, built from the content (R-01)', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('has the words of main with the build month 2026-12', () => {
    const { container } = render(<HomePage />);
    const body = screen.getByText(HERO_BODY);
    expect(body.tagName).toBe('P');
    expect(heroOf(container)?.contains(body)).toBe(true);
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

describe('the count follows the headline (R-06)', () => {
  afterEach(() => {
    vi.doUnmock('../../copy');
    vi.resetModules();
  });

  it('shows 3 words for a headline of three words', async () => {
    vi.resetModules();
    vi.doMock('../../copy', async (importOriginal) => {
      const actual = await importOriginal<typeof import('../../copy')>();
      return {
        ...actual,
        HeroText: { ...actual.HeroText, Headline: SHORT_HEADLINE },
      };
    });
    const { default: ChangedPage } = await import('../page');
    render(<ChangedPage />);
    expect(
      screen.getByRole('heading', { level: 1, name: SHORT_HEADLINE }),
    ).toBeTruthy();
    expect(screen.getByText('3 words')).toBeTruthy();
  });
});

describe('the Work section (motion-foundation R-15)', () => {
  it('follows the hero, with id="work", the heading Work and the body of the Copy table', () => {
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

  it('has 80px above and below, 112px from md and 144px from lg, and no hairline (look-home R-01)', () => {
    render(<HomePage />);
    const work = document.getElementById(SectionId.Work);
    expect(classesOf(work)).toEqual([...SECTION_PADDING, FOCUS_TARGET_CLASS]);
  });
});

describe('the sections that a header link goes to (Next 34, backlog item 27 (c))', () => {
  it.each([SectionId.Work, SectionId.Contact])(
    'section#%s can take the focus of a script, is not in the tab order, draws no outline when it has it, and is named by its heading',
    (id) => {
      render(<HomePage />, { wrapper: ExportImages });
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

  it('names the two sections Work and Write to me', () => {
    render(<HomePage />, { wrapper: ExportImages });
    expect(
      screen
        .getAllByRole('region')
        .map((region) => region.getAttribute('aria-labelledby')),
    ).toEqual([
      sectionHeadingId(SectionId.Work),
      sectionHeadingId(SectionId.Contact),
    ]);
    expect(screen.getByRole('region', { name: WorkText.Heading })).toBeTruthy();
    expect(
      screen.getByRole('region', { name: ContactText.Heading }),
    ).toBeTruthy();
  });

  it('no other section can take the focus', () => {
    const { container } = render(<HomePage />, { wrapper: ExportImages });
    expect(
      sectionsOf(container)
        .filter((section) => section.hasAttribute('tabindex'))
        .map((section) => section.id),
    ).toEqual([SectionId.Work, SectionId.Contact]);
  });
});

describe('the home page with no script (motion-foundation R-11)', () => {
  it('holds the Work heading and its body in the HTML, with no style that hides them: the one style is that of next/image, on each capture and on the photograph', () => {
    const html = renderToStaticMarkup(<HomePage />);
    expect(html).toContain(WorkText.Body);
    expect(html).toContain(`id="${SectionId.Work}"`);
    expect(html.match(/<h2[^>]*>.*?<\/h2>/)?.[0]).toContain(WorkText.Heading);
    expect(styleAttributesOf(html)).toEqual(
      Array.from({ length: STUDIES.length + 1 }, () => NEXT_IMAGE_STYLE),
    );
    expect(html).not.toMatch(/\shidden[\s=>]/);
  });
});

enum HomeSection {
  Hero = 0,
  Work = 1,
  HowIWork = 2,
  Experience = 3,
  Contact = 4,
}

const SECTION_COUNT = 5;
const ROLE_COUNT = 8;

const sectionsOf = (container: HTMLElement): ReadonlyArray<HTMLElement> =>
  Array.from(container.children).filter(
    (child): child is HTMLElement => child instanceof HTMLElement,
  );

const renderSection = (section: HomeSection): HTMLElement => {
  const { container } = render(<HomePage />, { wrapper: ExportImages });
  return sectionsOf(container)[section] as HTMLElement;
};

describe('the hero intro (hero R-01, R-02)', () => {
  it('every intro class starts with the prefix that the checks of this file read', () => {
    expect(Object.values(IntroClass).filter(isIntroClass)).toEqual(
      Object.values(IntroClass),
    );
  });

  it('the hero section has intro-play on a full load', () => {
    const { container } = render(<HomePage />);
    expect(classesOf(heroOf(container))).toContain(IntroClass.Play);
  });

  it('marks only the dimension line under the headline and the hover line as parts of the intro: the words, the body and the actions are at rest', () => {
    const { container } = render(<HomePage />);
    const hero = heroOf(container);
    const lines = Array.from(hero?.querySelectorAll('*') ?? []).filter(
      (element) => introClassesOf(element).length > 0,
    );
    expect(lines.map(introClassesOf)).toEqual([
      [IntroClass.Line],
      [IntroClass.Line],
    ]);
    expect(lines[0]?.textContent).toBe(HeroText.HoverValue);
    expect(lines[1]?.contains(screen.getByText('13 words'))).toBe(true);
  });

  it('holds intro-play in the static HTML, with no style attribute (R-02)', () => {
    const html = renderToStaticMarkup(<HomePage />);
    expect(html.match(/<section[^>]*>/)?.[0]).toContain(IntroClass.Play);
    expect(html.match(HERO_HTML)?.[0]).not.toContain('style=');
  });

  it('the hero is a section with no id, which holds the h1', () => {
    const { container } = render(<HomePage />);
    const hero = heroOf(container);
    expect(hero?.tagName).toBe('SECTION');
    expect(hero?.id).toBe('');
    expect(screen.getByRole('heading', { level: 1 }).closest('section')).toBe(
      hero,
    );
  });

  it('the sections after the hero have no intro class', () => {
    const { container } = render(<HomePage />, { wrapper: ExportImages });
    expect(
      sectionsOf(container)
        .slice(HomeSection.Work)
        .flatMap((section) =>
          Array.from(section.querySelectorAll('*')).flatMap(introClassesOf),
        ),
    ).toEqual([]);
  });
});

describe('the entries of the Work section (work R-01, R-02, R-11)', () => {
  it('are three items of an ol after the body, in the sequence of STUDIES, each with an image, an h3, its meta line and its value', () => {
    render(<HomePage />, { wrapper: ExportImages });
    const work = document.getElementById(SectionId.Work);
    const list = work?.querySelector('ol');
    expect(list?.previousElementSibling?.textContent).toBe(WorkText.Body);
    expect(list?.getAttribute('role')).toBe('list');
    const items = Array.from(list?.children ?? []);
    expect(items.map((item) => item.tagName)).toEqual(['LI', 'LI', 'LI']);
    expect(items.map((item) => item.getAttributeNames())).toEqual([[], [], []]);
    expect(
      items.map((item) => [
        item.querySelectorAll('img').length,
        item.querySelector('h3')?.textContent,
        item.querySelector('h3 + p')?.textContent,
      ]),
    ).toEqual(STUDIES.map((study) => [1, study.title, workMetaLine(study)]));
    expect(
      STUDIES.map((study) =>
        within(work as HTMLElement)
          .getByRole('link', { name: study.title })
          .getAttribute('href'),
      ),
    ).toEqual(['/work/continue', '/work/marys-land-farm', '/work/ravel']);
  });

  it('holds each value at its end in the HTML, before any script (R-11)', () => {
    const html = renderToStaticMarkup(
      <ExportImages>
        <HomePage />
      </ExportImages>,
    );
    Object.values(WORK_ENTRY_VALUES).forEach((value) =>
      expect(html).toContain(valueText(value)),
    );
    expect(html).toContain(`${CONTINUE_BRAND_COUNT}+ brands`);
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

describe('the sections after Work (home-sections R-13)', () => {
  it('are How I work, Experience and Contact, in that sequence, each a section with the padding of Work and no hairline (look-home R-01)', () => {
    const { container } = render(<HomePage />, { wrapper: ExportImages });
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
      ['SECTION', WorkText.Heading, [...SECTION_PADDING, FOCUS_TARGET_CLASS]],
      ['SECTION', HowIWorkText.Heading, SECTION_PADDING],
      ['SECTION', ExperienceText.Heading, SECTION_PADDING],
      [
        'SECTION',
        ContactText.Heading,
        [...SECTION_PADDING, FOCUS_TARGET_CLASS],
      ],
    ]);
  });

  it('no section has a hairline (look-home R-01)', () => {
    const { container } = render(<HomePage />, { wrapper: ExportImages });
    expect(
      sectionsOf(container).flatMap((section) =>
        classesOf(section).filter((name) => name.startsWith('border')),
      ),
    ).toEqual([]);
  });
});

describe('How I work (home-sections R-01, R-02, R-03)', () => {
  it('has its heading, the photograph, and the four lines in sequence', () => {
    const section = renderSection(HomeSection.HowIWork);
    expect(
      within(section).getByRole('heading', {
        level: 2,
        name: HowIWorkText.Heading,
      }),
    ).toBeTruthy();
    expect(section.querySelectorAll('img')).toHaveLength(1);
    expect(
      Array.from(section.querySelectorAll('li')).map(
        (item) => item.textContent,
      ),
    ).toEqual([
      'I write the spec before the code. Every feature of ravel has one, with the checks that say it’s done.',
      testingLine(RAVEL_MEASURES),
      'My hours are flexible. I set them to overlap with your team’s day.',
      'I use Claude Code every day, under written conventions and a review step it can’t skip.',
    ]);
  });
});

describe('the photograph (home-sections R-14, R-16)', () => {
  it('is an img of 960 by 960 from our origin, that loads only near the screen, with the alt Jeff Lagarde', () => {
    const image = renderSection(HomeSection.HowIWork).querySelector('img');
    expect([
      image?.getAttribute('width'),
      image?.getAttribute('height'),
      image?.getAttribute('loading'),
      image?.getAttribute('alt'),
    ]).toEqual(['960', '960', 'lazy', 'Jeff Lagarde']);
    expect(image?.getAttribute('src')).toMatch(
      /^\/_next\/static\/media\/.*portrait\.webp$/,
    );
  });

  it('sits in the square frame of the captures with its inset edge and corners of 16px, and no motion of its own (look-home R-03)', () => {
    const frame = renderSection(HomeSection.HowIWork).querySelector(
      'img',
    )?.parentElement;
    expect(classesOf(frame).toSorted()).toEqual(
      [
        'relative',
        'aspect-square',
        'w-full',
        'max-w-120',
        'overflow-hidden',
        'after:pointer-events-none',
        'after:absolute',
        'after:inset-0',
        'after:outline-1',
        'after:-outline-offset-1',
        'after:outline-image-edge',
        ...FRAME_CORNERS,
      ].toSorted(),
    );
  });
});

describe('Experience (home-sections R-04, R-05, R-06)', () => {
  it('has its heading, the line with 8 roles, the note, and the link to the full résumé', () => {
    const section = renderSection(HomeSection.Experience);
    expect(
      within(section).getByRole('heading', {
        level: 2,
        name: ExperienceText.Heading,
      }),
    ).toBeTruthy();
    expect(within(section).getByText(ExperienceText.Note).tagName).toBe('P');
    const link = within(section).getByRole('link', {
      name: ExperienceText.FullResume,
    });
    expect(link.getAttribute('href')).toBe(Route.Resume);
    expect(
      section.querySelector('ol')?.nextElementSibling?.contains(link),
    ).toBe(true);
  });

  it('measures the roles with the one dimension line of the section, as one text: 8 roles', () => {
    const section = renderSection(HomeSection.Experience);
    const value = within(section).getByText('8 roles');
    expect(value.children).toHaveLength(0);
  });

  it('lists the eight roles in an ol, in the sequence of ROLES, each with its title, company, location, months and line, in that reading order', () => {
    const list = renderSection(HomeSection.Experience).querySelector('ol');
    expect(list?.getAttribute('role')).toBe('list');
    const items = Array.from(list?.children ?? []);
    expect(items).toHaveLength(ROLE_COUNT);
    expect(
      items.map((item) =>
        Array.from(item.children).map((part) => [
          part.tagName,
          part.textContent,
        ]),
      ),
    ).toEqual(
      ROLE_ROWS.map(([title, where, months], index) => [
        ['H3', title],
        ['P', where],
        ['P', months],
        ['P', ROLES[index]?.line],
      ]),
    );
  });
});

describe('Contact (home-sections R-07, I-04)', () => {
  it('has the id contact, the heading, the body, the address as a mailto: link, the copy button, then GitHub, LinkedIn and Résumé', () => {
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
      [`${LinkLabel.GitHub}↗`, ProfileUrl.GitHub],
      [`${LinkLabel.LinkedIn}↗`, ProfileUrl.LinkedIn],
      [LinkLabel.Resume, Route.Resume],
    ]);
  });

  it('shows the address in type-heading, the primary action of the section', () => {
    const address = within(renderSection(HomeSection.Contact)).getByRole(
      'link',
      { name: CONTACT_ADDRESS },
    );
    expect(classesOf(address.parentElement)).toContain('type-heading');
  });

  it('is where the header link Write to me goes (I-04)', () => {
    expect(Route.Contact).toBe(`/#${SectionId.Contact}`);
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
    const html = renderToStaticMarkup(
      <ExportImages>
        <HomePage />
      </ExportImages>,
    );
    expect(addressLinksOutsideButtons(html)).toEqual([SectionId.Contact]);
  });

  it('a page with the address only in a button fails the check', () => {
    expect(
      addressLinksOutsideButtons(
        `<section id="contact"><button><a href="${CONTACT_MAILTO}">${CONTACT_ADDRESS}</a></button></section>`,
      ),
    ).toEqual([]);
  });

  it('the server render hides the copy button and shows 8 roles', () => {
    const html = renderToStaticMarkup(
      <ExportImages>
        <HomePage />
      </ExportImages>,
    );
    expect(
      html.match(/<button[^>]*class="([^"]*)"/)?.[1]?.split(' '),
    ).toContain('invisible');
    expect(html).toContain(valueText({ count: ROLES.length, after: ' roles' }));
  });
});

const partsOf = (section: HTMLElement): ReadonlyArray<Element> =>
  Array.from(section.firstElementChild?.children ?? []);

const LINE_CLASSES = /line-pending|line-play/g;

const lineClassesIn = (html: string): ReadonlyArray<string> =>
  Array.from(html.matchAll(LINE_CLASSES), ([name]) => name);

describe('the types and the distances of the four sections (look-home R-02)', () => {
  it('Work: the heading, the body 16px below in type-lead, and the entries 64px below, 96px apart', () => {
    const [heading, body, entries] = partsOf(renderSection(HomeSection.Work));
    expect(heading?.tagName).toBe('H2');
    expect(classesOf(body)).toEqual(['mt-4', ...LEAD_TEXT]);
    expect(classesOf(entries)).toEqual(['mt-16', 'flex', 'flex-col', 'gap-24']);
  });

  it('How I work: the heading, then 64px below the grid of a work entry with the photograph and the four lines in type-body, 24px apart, at the body measure', () => {
    const [, grid] = partsOf(renderSection(HomeSection.HowIWork));
    expect(classesOf(grid)).toEqual([
      'mt-16',
      'grid',
      'gap-6',
      'md:grid-cols-2',
      'md:items-center',
      'md:gap-12',
    ]);
    expect(classesOf(grid?.querySelector('ul'))).toEqual([
      'flex',
      'max-w-body',
      'flex-col',
      'gap-6',
      'type-body',
    ]);
  });

  it('Experience: the heading, the line 32px below, the note 32px below in type-lead, the roles 64px below and 40px apart, and Full résumé 48px below', () => {
    const [heading, line, note, roles, resume] = partsOf(
      renderSection(HomeSection.Experience),
    );
    expect(heading?.tagName).toBe('H2');
    expect(classesOf(line)).toEqual(['mt-8']);
    expect(classesOf(note)).toEqual(['mt-8', ...LEAD_TEXT]);
    expect(classesOf(roles)).toEqual(['mt-16', 'flex', 'flex-col', 'gap-10']);
    expect(classesOf(resume)).toEqual(['mt-12']);
  });

  it('a role: the title in type-heading, the place in type-body, the months in type-label, all muted but the title and the line, and the line at the body measure', () => {
    const role = renderSection(HomeSection.Experience).querySelector('ol li');
    expect(Array.from(role?.children ?? []).map(classesOf)).toEqual([
      ['type-heading', 'text-balance', 'md:col-start-2'],
      ['type-body', 'text-muted-foreground', 'md:col-start-2'],
      [
        'type-label',
        'text-muted-foreground',
        'md:col-start-1',
        'md:row-start-1',
      ],
      ['mt-1', 'max-w-body', 'type-body', 'text-pretty', 'md:col-start-2'],
    ]);
  });

  it('Contact: the heading, and the contact block 16px below', () => {
    const [heading, block] = partsOf(renderSection(HomeSection.Contact));
    expect(heading?.tagName).toBe('H2');
    expect(classesOf(block)).toEqual(['mt-4']);
  });
});

describe('the lines below the first screen (look-home R-07, I-01)', () => {
  it('each of the four lines below the hero, three in the entries and one in Experience, is the child of the div of InViewLine', () => {
    const { container } = render(<HomePage />, { wrapper: ExportImages });
    const lines = sectionsOf(container)
      .slice(HomeSection.Work)
      .flatMap((section) =>
        Array.from(section.querySelectorAll('p')).filter((paragraph) =>
          classesOf(paragraph).includes('text-primary'),
        ),
      );
    expect(lines.map((line) => line.textContent)).toEqual([
      ...Object.values(WORK_ENTRY_VALUES).map(valueText),
      '8 roles',
    ]);
    expect(
      lines.map((line) => [
        line.parentElement?.tagName,
        line.parentElement?.getAttributeNames(),
      ]),
    ).toEqual(lines.map(() => ['DIV', []]));
  });

  it('the HTML of the server holds no class of a hidden or a playing line', () => {
    const html = renderToStaticMarkup(
      <ExportImages>
        <HomePage />
      </ExportImages>,
    );
    expect(lineClassesIn(html)).toEqual([]);
  });

  it('a copy of a work entry with line-pending in its markup fails the check', () => {
    expect(
      lineClassesIn('<li><div class="line-pending"><p>13 words</p></div></li>'),
    ).toEqual(['line-pending']);
  });
});
