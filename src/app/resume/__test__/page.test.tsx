import { render, screen, within } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  childClassesOf,
  classesOf,
  classListOf,
} from '../../../__test__/helpers/classes';
import { SocialKey, socialKeysOf } from '../../../__test__/helpers/metadata';
import { STACKS_OF_THE_TABLE } from '../../../__test__/helpers/stacks';
import { SectionGap } from '../../../components/page-section';
import { RoleEntry } from '../../../components/role-entry';
import { ProfileUrl } from '../../../content/profile';
import { type Role, ROLES } from '../../../content/roles';
import { STUDIES } from '../../../content/studies';
import { Glyph, urlText } from '../../../copy';
import { Route } from '../../../routes';
import { CONTACT_ADDRESS, CONTACT_MAILTO, SITE_URL } from '../../../site';
import ResumePage, { metadata } from '../page';

const MOTION_CLASS = /^(motion|intro)-/;

const renderPage = (): HTMLElement => render(<ResumePage />).container;

const sectionNamed = (container: HTMLElement, name: string): HTMLElement => {
  const section = within(container)
    .getByRole('heading', { level: 2, name })
    .closest('section');
  if (section === null) throw new Error(`no section ${name}`);
  return section;
};

const textsOf = (element: Element): ReadonlyArray<string> =>
  Array.from(element.querySelectorAll('h3, p'), (part) => part.textContent);

describe('the top of the résumé (R-02)', () => {
  it('starts with one h1, Jeff Lagarde, then the role and the place', () => {
    const container = renderPage();
    expect(screen.getAllByRole('heading', { level: 1 })).toEqual([
      screen.getByRole('heading', { level: 1, name: 'Jeff Lagarde' }),
    ]);
    const top = container.querySelector('h1')?.parentElement;
    expect(
      Array.from(top?.querySelectorAll(':scope > p') ?? [])
        .slice(0, 2)
        .map((line) => line.textContent),
    ).toEqual(['Full stack engineer', 'Philippines, UTC+8']);
  });

  it('shows the four links, with these texts, to these addresses', () => {
    const container = renderPage();
    const list = container.querySelector('h1 ~ ul');
    expect(
      within(list as HTMLElement)
        .getAllByRole('link')
        .map((link) => [link.textContent, link.getAttribute('href')]),
    ).toEqual([
      [CONTACT_ADDRESS, CONTACT_MAILTO],
      [urlText(SITE_URL), Route.Home],
      [`${urlText(ProfileUrl.GitHub)}${Glyph.ExternalLink}`, ProfileUrl.GitHub],
      [
        `${urlText(ProfileUrl.LinkedIn)}${Glyph.ExternalLink}`,
        ProfileUrl.LinkedIn,
      ],
    ]);
  });
});

describe('the summary (R-03)', () => {
  it('is the sentence with the year and the regions', () => {
    renderPage();
    expect(
      screen.getByText(
        'I have written production TypeScript since 2021, and since 2023 for remote teams in the UK, the US, Australia and Europe.',
      ),
    ).toBeTruthy();
  });
});

describe('Experience (R-04)', () => {
  it('shows the eight roles in the sequence of ROLES, each with its title, place, months, line and stack', () => {
    const items = sectionNamed(renderPage(), 'Experience').querySelectorAll(
      'ol > li',
    );
    expect(Array.from(items, textsOf)).toEqual(
      ROLES.map((role, index) => [
        role.title,
        expect.stringContaining(role.company),
        expect.stringMatching(/\d{4}/),
        role.line,
        STACKS_OF_THE_TABLE[index],
      ]),
    );
  });

  it('gives the first role its place and its months as the page writes them', () => {
    const first = sectionNamed(renderPage(), 'Experience').querySelector(
      'ol > li',
    );
    expect(textsOf(first as Element).slice(0, 3)).toEqual([
      'Senior Software Engineer',
      'Continue Technologies, London, remote',
      'Oct 2024 to now',
    ]);
  });

  it('names each role by an h3, below the h2', () => {
    const section = sectionNamed(renderPage(), 'Experience');
    expect(
      within(section)
        .getAllByRole('heading', { level: 3 })
        .map((heading) => heading.textContent),
    ).toEqual(ROLES.map((role) => role.title));
  });
});

describe('Selected work (R-05)', () => {
  it('shows the three studies in sequence, each as a link to its study, with its meta line', () => {
    const section = sectionNamed(renderPage(), 'Selected work');
    expect(
      Array.from(section.querySelectorAll('ol > li'), (item) => [
        within(item as HTMLElement)
          .getByRole('link')
          .getAttribute('href'),
        ...textsOf(item),
      ]),
    ).toEqual([
      ['/work/continue', STUDIES[0]?.title, 'Continue, 2024 to now'],
      [
        '/work/marys-land-farm',
        STUDIES[1]?.title,
        'Mary’s Land Farm, built at Tempo, 2026',
      ],
      ['/work/ravel', STUDIES[2]?.title, 'ravel, my own product, 2026'],
    ]);
    expect(STUDIES).toHaveLength(3);
  });
});

describe('Education (R-06)', () => {
  it('shows BS Computer Engineering, AMA Computer College, 2019', () => {
    const section = sectionNamed(renderPage(), 'Education');
    expect(section.querySelector('p')?.textContent).toBe(
      'BS Computer Engineering, AMA Computer College, 2019',
    );
  });
});

describe('the download link (R-07, R-08)', () => {
  it('downloads the PDF from its path, and is hidden in print', () => {
    renderPage();
    const link = screen.getByRole('link', { name: 'Download the PDF' });
    expect(link.getAttribute('href')).toBe('/jeff-lagarde-resume.pdf');
    expect(link.hasAttribute('download')).toBe(true);
    expect(classesOf(link.parentElement)).toContain('print:hidden');
  });
});

describe('print (R-08)', () => {
  it('keeps each role and each study on one page, and each h2 with its first item', () => {
    const container = renderPage();
    expect(
      Array.from(container.querySelectorAll('ol > li')).every((item) =>
        classesOf(item).includes('print:break-inside-avoid'),
      ),
    ).toBe(true);
    expect(container.querySelectorAll('ol > li')).toHaveLength(
      ROLES.length + STUDIES.length,
    );
    expect(
      Array.from(container.querySelectorAll('h2'), (heading) =>
        classesOf(heading).includes('print:break-after-avoid'),
      ),
    ).toEqual([true, true, true]);
  });
});

describe('the headings (Extra checks)', () => {
  it('are one h1, then the three h2, with the h3 of the roles under Experience', () => {
    const container = renderPage();
    expect(
      Array.from(container.querySelectorAll('h1, h2, h3'), (heading) =>
        heading.tagName.toLowerCase(),
      ),
    ).toEqual(['h1', 'h2', ...ROLES.map(() => 'h3'), 'h2', 'h2']);
  });
});

describe('the metadata (R-10, D1, launch-meta R-01, R-02, I-01)', () => {
  it('gives the canonical link /resume', () => {
    expect(metadata.alternates?.canonical).toBe('/resume');
  });

  it('has the title "Résumé" and the description of the Pages table', () => {
    expect(metadata.title).toBe('Résumé');
    expect(metadata.description).toBe(
      'The roles, dates and stack of Jeff Lagarde, full stack engineer. Print it or download the PDF.',
    );
  });

  it('sets no openGraph and no twitter', () => {
    expect(socialKeysOf(metadata)).toEqual([]);
  });

  it('a copy that sets openGraph, even with only its url, is refused', () => {
    expect(
      socialKeysOf({ ...metadata, openGraph: { url: '/resume' } }),
    ).toEqual([SocialKey.OpenGraph]);
    expect(socialKeysOf({ ...metadata, twitter: { card: 'summary' } })).toEqual(
      [SocialKey.Twitter],
    );
  });
});

describe('nothing moves (R-11)', () => {
  it('holds no motion class and no intro class', () => {
    const html = renderToStaticMarkup(<ResumePage />);
    expect(
      Array.from(
        new DOMParser()
          .parseFromString(html, 'text/html')
          .querySelectorAll('*'),
      ).flatMap((element) =>
        classesOf(element).filter((name) => MOTION_CLASS.test(name)),
      ),
    ).toEqual([]);
  });
});

describe('the look of the résumé (index-pages R-06, R-07, R-25, R-26)', () => {
  it('starts 40px below the top row on a screen, and at the top of the sheet in print, in the column', () => {
    const top = renderPage().firstElementChild;
    expect(classesOf(top)).toEqual([
      'pt-10',
      'text-muted-foreground',
      'print:pt-0',
    ]);
    expect(classesOf(top?.firstElementChild)).toContain('max-w-column');
  });

  it('shows the name and the role in print only, and a screen reader gets the two; then the place, the links 16px below, the download 20px below, and the summary 24px below at the measure', () => {
    const column = renderPage().querySelector('h1')?.parentElement;
    expect(childClassesOf(column)).toEqual([
      ['sr-only', 'font-medium', 'text-foreground', 'print:not-sr-only'],
      ['sr-only', 'print:not-sr-only'],
      [],
      ['mt-4', 'flex', 'flex-wrap', 'gap-5', 'print:gap-y-1'],
      ['mt-5', 'print:hidden'],
      ['mt-6', 'max-w-measure', 'text-pretty'],
    ]);
  });

  it('has three sections after its top, each with the usual distance above it', () => {
    const [, ...sections] = Array.from(renderPage().children);
    expect(
      sections.map((section) => [
        section.tagName,
        section.querySelector('h2')?.textContent,
        classesOf(section),
      ]),
    ).toEqual(
      ['Experience', 'Selected work', 'Education'].map((name) => [
        'SECTION',
        name,
        classListOf(SectionGap.Section),
      ]),
    );
  });

  it('has each role as the row of / with its line 4px below and its stack directly below the line, the two at the measure', () => {
    const roles = Array.from(
      sectionNamed(renderPage(), 'Experience').querySelectorAll('ol > li'),
    );
    expect(roles.map((role) => childClassesOf(role).slice(1))).toEqual(
      roles.map(() => [
        ['mt-1', 'max-w-measure', 'text-pretty'],
        ['max-w-measure', 'text-pretty'],
      ]),
    );
    const { container: row } = render(<RoleEntry role={ROLES[0] as Role} />);
    expect(roles[0]?.firstElementChild?.outerHTML).toBe(
      row.firstElementChild?.innerHTML,
    );
  });

  it('has each study with 10px above and below, its title at weight 500 in --foreground, and its meta line in the colour of the section', () => {
    const work = sectionNamed(renderPage(), 'Selected work');
    const studies = Array.from(work.querySelectorAll('ol > li'));
    expect(
      studies.map((study) => [classesOf(study), ...childClassesOf(study)]),
    ).toEqual(
      studies.map(() => [
        ['py-2.5', 'print:break-inside-avoid'],
        ['font-medium', 'text-foreground'],
        [],
      ]),
    );
  });
});
