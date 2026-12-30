import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { classesOf } from '../../__test__/helpers/classes';
import { Column } from '../column';

describe('Column (index-foundation, the column)', () => {
  it('is a centred div of the column width around its children, with 20px at each side and 24px from sm', () => {
    const { container } = render(
      <Column>
        <p>The text</p>
      </Column>,
    );
    const [column] = Array.from(container.children);
    expect(column?.tagName).toBe('DIV');
    expect(column?.textContent).toBe('The text');
    expect(classesOf(column)).toEqual([
      'mx-auto',
      'w-full',
      'max-w-column',
      'px-5',
      'sm:px-6',
    ]);
  });
});
