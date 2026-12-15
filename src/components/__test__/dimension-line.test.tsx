import { render, screen } from '@testing-library/react';
import { classesOf } from '../../__test__/helpers/classes';
import { describe, expect, it } from 'vitest';
import { LineClass } from '../../motion/settings';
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
      `h-px flex-1 origin-left bg-primary ${LineClass.Rule}`,
      `h-px flex-1 origin-right bg-primary ${LineClass.Rule}`,
      'h-3 w-px bg-primary',
    ]);
  });

  it('sets its value in type-label, the role of a value: 12px on 16px in the mono face, in capitals (look-home R-02)', () => {
    render(<DimensionLine value="13 words" />);
    expect(classesOf(screen.getByText('13 words'))).toEqual(['type-label']);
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
  it('shows the number and the words after it as one text, in capitals by CSS', () => {
    render(<DimensionLine value={TESTS} id="work-ravel-value" />);
    const value = document.getElementById('work-ravel-value');
    expect(value?.textContent).toBe('2,048 tests');
    expect(value?.children).toHaveLength(0);
    expect(classesOf(value)).toEqual(['type-label']);
  });

  it('gives a screen reader the full value once', () => {
    const { container } = render(<DimensionLine value={TESTS} />);
    const line = container.firstElementChild;
    const visibleToReaders = Array.from(line?.children ?? []).filter(
      (child) => child.getAttribute('aria-hidden') !== 'true',
    );
    expect(visibleToReaders.map((child) => child.textContent)).toEqual([
      '2,048 tests',
    ]);
  });
});

const ruleOrigins = (line: Element | null): ReadonlyArray<string> =>
  Array.from(line?.querySelectorAll('*') ?? [])
    .filter((part) => classesOf(part).includes(LineClass.Rule))
    .map(
      (part) =>
        classesOf(part).find((name) => name.startsWith('origin-')) ?? '',
    );

describe('the two rules extend from their ticks toward the value (look-home R-08, D2)', () => {
  it('marks the two rules, the first from its left end and the second from its right end', () => {
    const { container } = render(<DimensionLine value="13 words" />);
    expect(ruleOrigins(container.firstElementChild)).toEqual([
      'origin-left',
      'origin-right',
    ]);
  });

  it('marks no tick and not the value, so they stay at rest', () => {
    render(<DimensionLine value="13 words" />);
    const marked = Array.from(document.querySelectorAll('*')).filter(
      (part) =>
        classesOf(part).includes(LineClass.Rule) &&
        !classesOf(part).includes('flex-1'),
    );
    expect(marked).toEqual([]);
    expect(classesOf(screen.getByText('13 words'))).not.toContain(
      LineClass.Rule,
    );
  });
});
