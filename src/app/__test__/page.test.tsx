import { render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { classesOf } from '../../__test__/helpers/classes';
import { HERO_BODY } from '../../__test__/helpers/hero';
import {
  ExportImages,
  NEXT_IMAGE_STYLE,
  styleAttributesOf,
} from '../../__test__/helpers/images';
import { socialKeysOf } from '../../__test__/helpers/metadata';
import { wordsByStep } from '../../__test__/helpers/words';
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
  splitWords,
  testingLine,
  valueText,
  WORK_ENTRY_VALUES,
  WorkText,
  workMetaLine,
} from '../../copy';
import { IntroClass, MotionClass } from '../../motion/settings';
import { Route, SectionId } from '../../routes';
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

  it('is as high as the small viewport, with the fixed header over its top', () => {
    const { container } = render(<HomePage />);
    expect(classesOf(container.firstElementChild)).toEqual(
      expect.arrayContaining(['min-h-svh', '-mt-header', 'pt-header']),
    );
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
      'I build web products from the database schema to the last hover state. Five years of production TypeScript for remote teams.',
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

  it('has the hairline at its top and half the section gap above and below its content, 32px on a phone and 48px from md (home-sections R-13)', () => {
    render(<HomePage />);
    const work = document.getElementById(SectionId.Work);
    expect(classesOf(work)).toEqual([
      'border-t',
      'border-border',
      'py-8',
      'md:py-12',
    ]);
  });

  it('puts the body in the group that moves after the heading', () => {
    render(<HomePage />);
    const body = screen.getByText(WorkText.Body);
    expect(classesOf(body.parentElement)).toContain(MotionClass.Group);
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

describe('the hero intro (hero R-01, R-02)', () => {
  it('the hero section has intro-play on a full load, and each word its step', () => {
    const { container } = render(<HomePage />);
    const hero = heroOf(container);
    expect(classesOf(hero)).toContain(IntroClass.Play);
    expect(wordsByStep(hero)).toEqual(splitWords(HeroText.Headline));
  });

  it('marks the dimension line and the group of the two actions as parts of the intro', () => {
    const { container } = render(<HomePage />);
    const hero = heroOf(container);
    expect(
      classesOf(screen.getByText('13 words').closest(`.${IntroClass.Line}`)),
    ).toContain(IntroClass.Line);
    const actions = hero?.getElementsByClassName(IntroClass.Actions) ?? [];
    expect(actions).toHaveLength(1);
    expect(
      Array.from(actions[0]?.querySelectorAll('a') ?? []).map(
        (link) => link.textContent,
      ),
    ).toEqual([LinkLabel.WriteToMe, LinkLabel.ReadResume]);
  });

  it('leaves the body out of the intro: neither it nor a wrapper inside the hero has an intro class', () => {
    const { container } = render(<HomePage />);
    const hero = heroOf(container);
    const body = screen.getByText(HERO_BODY);
    const wrappers = (element: Element | null): ReadonlyArray<Element> =>
      element === null || element === hero
        ? []
        : [element, ...wrappers(element.parentElement)];
    expect(
      wrappers(body).flatMap((element) =>
        classesOf(element).filter((name) =>
          Object.values(IntroClass).some((introClass) =>
            name.startsWith(introClass),
          ),
        ),
      ),
    ).toEqual([]);
  });

  it('holds intro-play in the static HTML, with no style attribute (R-02)', () => {
    const html = renderToStaticMarkup(<HomePage />);
    expect(html.match(/<section[^>]*>/)?.[0]).toContain(IntroClass.Play);
    expect(html.match(HERO_HTML)?.[0]).not.toContain('style=');
  });
});

describe('CSS and GSAP never control the same element (hero I-01)', () => {
  it('the hero has no motion-word or motion-group class, and is in no Entrance', () => {
    const { container } = render(<HomePage />);
    const hero = heroOf(container);
    Object.values(MotionClass).forEach((motionClass) =>
      expect(hero?.getElementsByClassName(motionClass)).toHaveLength(0),
    );
    expect(hero?.tagName).toBe('SECTION');
    expect(hero?.id).toBe('');
    expect(screen.getByRole('heading', { level: 1 }).closest('section')).toBe(
      hero,
    );
  });

  it('the Work section has no intro class', () => {
    render(<HomePage />);
    const work = document.getElementById(SectionId.Work);
    expect(
      Array.from(work?.querySelectorAll('*') ?? []).filter((element) =>
        classesOf(element).some((name) =>
          Object.values(IntroClass).some((introClass) =>
            name.startsWith(introClass),
          ),
        ),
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
    expect(
      items.map((item) => [
        item.querySelectorAll('img').length,
        item.querySelector('h3 .sr-only')?.textContent,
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
    expect(html).toContain(
      `data-count="${CONTINUE_BRAND_COUNT}">${CONTINUE_BRAND_COUNT}<`,
    );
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

const motionClassesUpTo = (
  element: Element | null,
  top: Element,
): ReadonlyArray<string> =>
  element === null || element === top
    ? []
    : [
        ...classesOf(element).filter((name) =>
          (Object.values(MotionClass) as ReadonlyArray<string>).includes(name),
        ),
        ...motionClassesUpTo(element.parentElement, top),
      ];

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
  it('are How I work, Experience and Contact, in that sequence, each a section with the hairline at its top and 32px or 48px above and below its content', () => {
    const { container } = render(<HomePage />, { wrapper: ExportImages });
    const sections = sectionsOf(container);
    expect(sections).toHaveLength(SECTION_COUNT);
    expect(
      sections
        .slice(HomeSection.Work)
        .map((section) => [
          section.tagName,
          section.querySelector('h2 .sr-only')?.textContent,
          classesOf(section),
        ]),
    ).toEqual(
      [
        WorkText.Heading,
        HowIWorkText.Heading,
        ExperienceText.Heading,
        ContactText.Heading,
      ].map((heading) => [
        'SECTION',
        heading,
        ['border-t', 'border-border', 'py-8', 'md:py-12'],
      ]),
    );
  });

  it('the hero has no hairline: the first one is at the top of Work', () => {
    const { container } = render(<HomePage />, { wrapper: ExportImages });
    expect(classesOf(sectionsOf(container)[HomeSection.Hero])).not.toContain(
      'border-t',
    );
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

  it('sits in the square frame of the captures with its inset edge, with no radius and no motion of its own', () => {
    const frame = renderSection(HomeSection.HowIWork).querySelector(
      'img',
    )?.parentElement;
    expect(classesOf(frame)).toEqual([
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
    ]);
  });
});

describe('the parts that move (home-sections R-12)', () => {
  it('the photograph and the list of Experience move only with their group', () => {
    const { container } = render(<HomePage />, { wrapper: ExportImages });
    const sections = sectionsOf(container);
    const photograph = sections[HomeSection.HowIWork]?.querySelector('img');
    const roles = sections[HomeSection.Experience]?.querySelector('ol');
    expect(
      motionClassesUpTo(
        photograph ?? null,
        sections[HomeSection.HowIWork] as HTMLElement,
      ),
    ).toEqual([MotionClass.Group]);
    expect(
      motionClassesUpTo(
        roles ?? null,
        sections[HomeSection.Experience] as HTMLElement,
      ),
    ).toEqual([MotionClass.Group]);
    expect(
      Array.from(roles?.querySelectorAll('*') ?? []).flatMap((element) =>
        classesOf(element).filter((name) =>
          (Object.values(MotionClass) as ReadonlyArray<string>).includes(name),
        ),
      ),
    ).toEqual([]);
  });

  it('Experience has the one line of the three sections, outside its group, and How I work and Contact have none', () => {
    const { container } = render(<HomePage />, { wrapper: ExportImages });
    const sections = sectionsOf(container);
    expect(
      [HomeSection.HowIWork, HomeSection.Experience, HomeSection.Contact].map(
        (section) =>
          sections[section]?.getElementsByClassName(MotionClass.Line).length,
      ),
    ).toEqual([0, 1, 0]);
    expect(
      sections[HomeSection.Experience]
        ?.querySelector(`.${MotionClass.Line}`)
        ?.closest(`.${MotionClass.Group}`),
    ).toBeNull();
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

  it('gives a screen reader only 8 roles, and hides the number that counts', () => {
    const line = renderSection(HomeSection.Experience).querySelector(
      `.${MotionClass.Line}`,
    );
    expect(line?.querySelector('.sr-only')?.textContent).toBe('8 roles');
    const counted = line?.querySelector(`.${MotionClass.Count}`)?.parentElement;
    expect(counted?.getAttribute('aria-hidden')).toBe('true');
    expect(counted?.textContent).toBe('8 roles');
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

  it('shows the address in text-heading, the primary action of the section', () => {
    const address = within(renderSection(HomeSection.Contact)).getByRole(
      'link',
      { name: CONTACT_ADDRESS },
    );
    expect(classesOf(address.parentElement)).toContain('text-heading');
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

  it('the server render hides the copy button and shows 8 as the count of the roles', () => {
    const html = renderToStaticMarkup(
      <ExportImages>
        <HomePage />
      </ExportImages>,
    );
    expect(
      html.match(/<button[^>]*class="([^"]*)"/)?.[1]?.split(' '),
    ).toContain('invisible');
    expect(html).toContain(`data-count="${ROLE_COUNT}">${ROLE_COUNT}<`);
    expect(html).toContain(valueText({ count: ROLES.length, after: ' roles' }));
  });
});
