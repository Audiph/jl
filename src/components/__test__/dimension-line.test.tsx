import { render, screen } from '@testing-library/react';
import { classesOf } from '../../__test__/helpers/classes';
import { describe, expect, it } from 'vitest';
import { DimensionLine, LineElement } from '../dimension-line';

describe('DimensionLine (R-09)', () => {
  it('gives a screen reader its value and nothing else', () => {
    const { container } = render(<DimensionLine value="13 words" />);
    const line = container.firstElementChild;
    expect(line?.textContent).toBe('13 words');
    const visibleToReaders = Array.from(line?.children ?? []).filter(
      (child) => child.getAttribute('aria-hidden') !== 'true',
    );
    expect(visibleToReaders.map((child) => child.textContent)).toEqual([
      '13 words',
    ]);
  });

  it('draws a hairline with a tick at each end, hidden from a screen reader', () => {
    const { container } = render(<DimensionLine value="13 words" />);
    const hidden = Array.from(
      container.firstElementChild?.children ?? [],
    ).filter((child) => child.getAttribute('aria-hidden') === 'true');
    const marks = hidden.flatMap((half) =>
      Array.from(half.children).map((mark) => mark.className),
    );
    expect(marks).toEqual([
      'h-3 w-px bg-primary',
      'h-px flex-1 bg-primary',
      'h-px flex-1 bg-primary',
      'h-3 w-px bg-primary',
    ]);
  });

  it('sets its value in the label step, in the mono face', () => {
    render(<DimensionLine value="13 words" />);
    expect(classesOf(screen.getByText('13 words'))).toEqual(
      expect.arrayContaining(['font-mono', 'text-label', 'uppercase']),
    );
  });

  it('is a paragraph by default, as each line of today', () => {
    const { container } = render(<DimensionLine value="13 words" />);
    expect(container.firstElementChild?.tagName).toBe('P');
  });

  it('is a span with the same parts when it must sit in a heading (hero R-05)', () => {
    const { container: paragraph } = render(<DimensionLine value="13 words" />);
    const { container } = render(
      <DimensionLine element={LineElement.Span} value="13 words" />,
    );
    const line = container.firstElementChild;
    expect(line?.tagName).toBe('SPAN');
    expect(line?.className).toBe(paragraph.firstElementChild?.className);
    expect(line?.innerHTML).toBe(paragraph.firstElementChild?.innerHTML);
  });
});
