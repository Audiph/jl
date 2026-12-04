import { render, screen } from '@testing-library/react';
import { classesOf } from '../../__test__/helpers/classes';
import { describe, expect, it } from 'vitest';
import { MotionClass } from '../../motion/settings';
import { DimensionLine, LineElement } from '../dimension-line';

const TESTS = { count: 2048, after: ' tests' };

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

  it('puts the id on its value, for the description of a link (work R-02)', () => {
    render(<DimensionLine value="Apr to Jun 2026" id="work-farm-value" />);
    expect(document.getElementById('work-farm-value')?.textContent).toBe(
      'Apr to Jun 2026',
    );
  });

  it('with no id writes no id, as the hero line of today', () => {
    const { container } = render(<DimensionLine value="13 words" />);
    expect(
      Array.from(container.querySelectorAll('*')).filter(
        (element) => element.id !== '',
      ),
    ).toEqual([]);
  });
});

describe('DimensionLine with a count (work R-04, R-09)', () => {
  it('shows the number and the words after it, in capitals by CSS', () => {
    const { container } = render(<DimensionLine value={TESTS} />);
    const shown = container.getElementsByClassName(MotionClass.Count)[0]
      ?.parentElement;
    expect(shown?.textContent).toBe('2,048 tests');
    expect(classesOf(shown?.parentElement)).toEqual(
      expect.arrayContaining(['font-mono', 'text-label', 'uppercase']),
    );
  });

  it('gives a screen reader only the full value, once, from a text that is not selected', () => {
    render(<DimensionLine value={TESTS} id="work-ravel-value" />);
    const full = document.getElementById('work-ravel-value');
    expect(full?.textContent).toBe('2,048 tests');
    expect(classesOf(full)).toEqual(['sr-only', 'select-none']);
    expect(full?.nextElementSibling?.getAttribute('aria-hidden')).toBe('true');
  });

  it('holds the number in its own span, which the count moves, with its end value and the value to count to', () => {
    const { container } = render(<DimensionLine value={TESTS} />);
    const number = container.getElementsByClassName(MotionClass.Count)[0];
    expect(number?.textContent).toBe('2,048');
    expect(number?.getAttribute('data-count')).toBe('2048');
    expect(classesOf(number)).toEqual(
      expect.arrayContaining(['inline-block', 'text-right']),
    );
  });

  it('a text value has no number to count', () => {
    const { container } = render(<DimensionLine value="Apr to Jun 2026" />);
    expect(container.getElementsByClassName(MotionClass.Count)).toHaveLength(0);
  });
});
