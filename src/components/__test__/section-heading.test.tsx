import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { classesOf } from '../../__test__/helpers/classes';
import { HeadingLevel, SectionHeading } from '../section-heading';

const LONG_HEADING = 'How I work';

describe('SectionHeading', () => {
  it('is one h2 whose accessible name is the full text', () => {
    render(<SectionHeading>{LONG_HEADING}</SectionHeading>);
    expect(screen.getAllByRole('heading', { level: 2 })).toEqual([
      screen.getByRole('heading', { level: 2, name: LONG_HEADING }),
    ]);
  });

  it('holds its text once, as one text with no element inside, so a copy gives it once', () => {
    const { container } = render(
      <SectionHeading>{LONG_HEADING}</SectionHeading>,
    );
    const heading = container.querySelector('h2');
    expect(heading?.children).toHaveLength(0);
    expect(heading?.textContent).toBe(LONG_HEADING);
  });

  it('writes no style, thus the heading is final with no script (motion-foundation R-11)', () => {
    const { container } = render(<SectionHeading>Work</SectionHeading>);
    expect(
      Array.from(container.querySelectorAll('*')).filter((element) =>
        element.hasAttribute('style'),
      ),
    ).toEqual([]);
  });
});

describe('SectionHeading as the title of a work entry (work R-01, R-02)', () => {
  it('is an h2 in type-title by default, with no id (look-home R-02)', () => {
    const { container } = render(<SectionHeading>Work</SectionHeading>);
    expect(classesOf(container.querySelector('h2'))).toEqual([
      'type-title',
      'text-balance',
    ]);
    expect(
      Array.from(container.querySelectorAll('*')).filter(
        (element) => element.id !== '',
      ),
    ).toEqual([]);
  });

  it('is an h3 in type-heading at the entry level, with the same words (look-home R-02)', () => {
    const { container } = render(
      <SectionHeading level={HeadingLevel.Entry}>
        {LONG_HEADING}
      </SectionHeading>,
    );
    const heading = screen.getByRole('heading', {
      level: 3,
      name: LONG_HEADING,
    });
    expect(classesOf(heading)).toEqual(['type-heading', 'text-balance']);
    expect(container.querySelector('h2')).toBeNull();
  });

  it('puts the id on the heading, for the name of a link', () => {
    render(
      <SectionHeading level={HeadingLevel.Entry} id="work-ravel-title">
        {LONG_HEADING}
      </SectionHeading>,
    );
    expect(document.getElementById('work-ravel-title')).toBe(
      screen.getByRole('heading', { level: 3, name: LONG_HEADING }),
    );
  });
});

describe('SectionHeading as the title of a study (studies R-03)', () => {
  it('is the one h1 in type-title, named by the full text, with no element inside (look-home R-14)', () => {
    render(
      <SectionHeading level={HeadingLevel.Page}>{LONG_HEADING}</SectionHeading>,
    );
    const heading = screen.getByRole('heading', {
      level: 1,
      name: LONG_HEADING,
    });
    expect(classesOf(heading)).toEqual(['type-title', 'text-balance']);
    expect(heading.children).toHaveLength(0);
  });
});
