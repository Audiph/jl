import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { classesOf } from '../../__test__/helpers/classes';
import { FOCUS_TARGET_CLASS, FOCUS_TARGET_TAB_INDEX } from '../../focus';
import { SectionId } from '../../routes';
import { PageSection } from '../page-section';

const HEADING = 'How I work';
const CONTENT = 'I write the spec before the code.';

const renderSection = (id?: SectionId): Element | null =>
  render(
    <PageSection heading={HEADING} {...(id === undefined ? {} : { id })}>
      <p>{CONTENT}</p>
    </PageSection>,
  ).container.firstElementChild;

describe('PageSection (index-home R-20)', () => {
  it('is a section with 72px above it, 56px below sm, as a margin, in the column', () => {
    const section = renderSection();
    expect(section?.tagName).toBe('SECTION');
    expect(classesOf(section)).toEqual(['mt-14', 'sm:mt-18']);
    expect(classesOf(section?.firstElementChild)).toContain('max-w-column');
  });

  it('has an h2 at weight 500 in the colour of the page, and 16px below it the content in --muted-foreground', () => {
    renderSection();
    const heading = screen.getByRole('heading', { level: 2, name: HEADING });
    expect(classesOf(heading)).toEqual(['mb-4', 'font-medium']);
    const content = screen.getByText(CONTENT).parentElement;
    expect(heading.nextElementSibling).toBe(content);
    expect(classesOf(content)).toEqual(['text-muted-foreground']);
  });

  it('with no id has no name, no id and no focus of its own', () => {
    const section = renderSection();
    expect(section?.getAttributeNames()).toEqual(['class']);
    expect(section?.querySelector('h2')?.hasAttribute('id')).toBe(false);
  });

  it('with an id is the target of a hash link: named by its heading, with the focus of a script and no outline (R-24)', () => {
    const section = renderSection(SectionId.Contact);
    expect(section?.id).toBe('contact');
    expect(screen.getByRole('region', { name: HEADING })).toBe(section);
    expect(section?.getAttribute('tabindex')).toBe(
      String(FOCUS_TARGET_TAB_INDEX),
    );
    expect(classesOf(section)).toEqual([
      'mt-14',
      'sm:mt-18',
      FOCUS_TARGET_CLASS,
    ]);
  });

  it.each([{ id: SectionId.Lab }, {}])(
    'with isScreenOnly and %j it does not print, and keeps its other classes (index-lab R-21)',
    (props) => {
      const { container } = render(
        <PageSection heading={HEADING} isScreenOnly {...props}>
          <p>{CONTENT}</p>
        </PageSection>,
      );
      expect(
        classesOf(container.firstElementChild).filter(
          (name) => name !== FOCUS_TARGET_CLASS,
        ),
      ).toEqual(['mt-14', 'sm:mt-18', 'print:hidden']);
    },
  );
});
