import { cleanup, render, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { classesOf } from '../../__test__/helpers/classes';
import { TEMPO_ROLE } from '../../content/roles';
import { RoleEntry } from '../role-entry';

const LINE = 'The line of the role';
const STACK = 'The stack of the role';

const renderRole = (children?: ReactNode): HTMLElement => {
  render(
    <ol>
      <RoleEntry role={TEMPO_ROLE}>{children}</RoleEntry>
    </ol>,
  );
  return screen.getByRole('listitem');
};

describe('a role of Experience (index-home R-10)', () => {
  it('has its title, its company with its location, and its months, and not what the role built', () => {
    const role = renderRole();
    expect(
      Array.from(role.querySelectorAll('h3, p'), (part) => [
        part.tagName,
        part.textContent,
      ]),
    ).toEqual([
      ['H3', 'Full Stack Software Engineer'],
      ['P', 'Tempo, US, remote'],
      ['P', 'Apr to Jun 2026'],
    ]);
    expect(role.textContent).not.toContain(TEMPO_ROLE.line);
  });

  it('is not a link and not in the tab order (R-08)', () => {
    const role = renderRole();
    expect(within(role).queryAllByRole('link')).toEqual([]);
    expect(
      [role, ...Array.from(role.querySelectorAll('*'))].filter((element) =>
        element.hasAttribute('tabindex'),
      ),
    ).toEqual([]);
  });

  it('has 10px above and below, the months as the last line below sm, and from sm at the right end on the line of the title, 24px or more from the text (R-03)', () => {
    const role = renderRole();
    expect(classesOf(role)).toEqual(['py-2.5', 'print:break-inside-avoid']);
    expect(role.children).toHaveLength(1);
    expect(classesOf(role.firstElementChild)).toEqual([
      'flex',
      'flex-col',
      'sm:flex-row',
      'sm:items-baseline',
      'sm:justify-between',
      'sm:gap-6',
    ]);
  });

  it('has its title at weight 500 in --foreground and its months in the mono face (R-20)', () => {
    const role = renderRole();
    expect(classesOf(role.querySelector('h3'))).toEqual([
      'font-medium',
      'text-foreground',
    ]);
    expect(classesOf(within(role).getByText('Apr to Jun 2026'))).toEqual([
      'type-value',
    ]);
  });
});

describe('a role with more text below its row (index-pages R-07)', () => {
  it('has the children directly below the row, in their sequence, and the row does not change', () => {
    const row = renderRole().firstElementChild?.outerHTML;
    cleanup();
    const role = renderRole(
      <>
        <p>{LINE}</p>
        <p>{STACK}</p>
      </>,
    );
    expect(role.firstElementChild?.outerHTML).toBe(row);
    expect(
      Array.from(role.children, (part) => [part.tagName, part.textContent]),
    ).toEqual([
      ['DIV', role.firstElementChild?.textContent],
      ['P', LINE],
      ['P', STACK],
    ]);
  });
});
