import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { classesOf } from '../../__test__/helpers/classes';
import { TicketCode } from '../ticket-code';

const FIRST_CELLS: ReadonlyArray<string> = ['0,0', '1,0', '2,0', '3,0', '4,0'];
const DARK_CELLS = 89;
const RUN = /M(\d+) (\d+)h(\d+)v1h-\3z/g;

const renderCode = (): Element | null =>
  render(<TicketCode />).container.firstElementChild;

const cellsOf = (code: Element | null): ReadonlyArray<string> =>
  Array.from(
    (code?.querySelector('path')?.getAttribute('d') ?? '').matchAll(RUN),
  ).flatMap(([, column, row, length]) =>
    Array.from(
      { length: Number(length) },
      (_cell, place) => `${Number(column) + place},${row}`,
    ),
  );

describe('TicketCode (index-lab, piece 2)', () => {
  it('is a drawing of 13 by 13 cells that a screen reader does not read', () => {
    const code = renderCode();
    expect(code?.getAttribute('aria-hidden')).toBe('true');
    expect(code?.getAttribute('viewBox')).toBe('0 0 13 13');
    expect(cellsOf(code)).toHaveLength(DARK_CELLS);
    expect(cellsOf(code).slice(0, FIRST_CELLS.length)).toEqual(FIRST_CELLS);
    expect(cellsOf(code)).toContain('12,12');
    expect(cellsOf(code)).not.toContain('0,5');
  });

  it('is 92px wide with a corner of 8px, in the two colours of the code, and keeps them with forced colours', () => {
    expect(classesOf(renderCode())).toEqual(
      expect.arrayContaining([
        'size-23',
        'rounded-panel',
        'bg-lab-code',
        'fill-lab-code-cell',
        'forced-color-adjust-none',
      ]),
    );
  });
});
