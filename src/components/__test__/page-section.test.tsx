import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { classesOf } from '../../__test__/helpers/classes';
import { FOCUS_TARGET_CLASS, FOCUS_TARGET_TAB_INDEX } from '../../focus';
import { SectionId } from '../../routes';
import { PageSection, SectionGap } from '../page-section';

const HEADING = 'How I work';
const CONTENT = 'I write the spec before the code.';

const GAP_CLASSES: ReadonlyArray<string> = ['mt-14', 'sm:mt-18', 'print:mt-8'];

const renderSection = (id?: SectionId): Element | null =>
  render(
    <PageSection heading={HEADING} {...(id === undefined ? {} : { id })}>
      <p>{CONTENT}</p>
    </PageSection>,
  ).container.firstElementChild;

describe('PageSection (index-home R-20)', () => {
  it('is a section with 72px above it, 56px below sm and 32px in print, as a margin, in the column (index-pages R-04, R-26)', () => {
    const section = renderSection();
    expect(section?.tagName).toBe('SECTION');
    expect(classesOf(section)).toEqual(GAP_CLASSES);
    expect(classesOf(section?.firstElementChild)).toContain('max-w-column');
  });

  it('has an h2 at weight 500 in the colour of the page, and 16px below it the content in --muted-foreground', () => {
    renderSection();
    const heading = screen.getByRole('heading', { level: 2, name: HEADING });
    expect(classesOf(heading)).toEqual([
      'mb-4',
      'font-medium',
      'print:break-after-avoid',
    ]);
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
    expect(classesOf(section)).toEqual([...GAP_CLASSES, FOCUS_TARGET_CLASS]);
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
      ).toEqual([...GAP_CLASSES, 'print:hidden']);
    },
  );

  it('with the gap of a part it has 40px above it, 32px below sm and 24px in print, and the same heading and content (index-pages R-04, R-26)', () => {
    const { container } = render(
      <PageSection heading={HEADING} gap={SectionGap.Part}>
        <p>{CONTENT}</p>
      </PageSection>,
    );
    const part = container.firstElementChild;
    expect(classesOf(part)).toEqual(['mt-8', 'sm:mt-10', 'print:mt-6']);
    expect(part?.innerHTML).toBe(renderSection()?.innerHTML);
  });
});
