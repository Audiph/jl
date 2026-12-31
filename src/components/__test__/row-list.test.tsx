import { fireEvent, render, screen } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { classesOf } from '../../__test__/helpers/classes';
import { PointerType } from '../pointer-type';
import { RowList } from '../row-list';

enum Row {
  First = 'First role',
  Second = 'Second role',
}

interface HighlightView {
  readonly top: string;
  readonly height: string;
  readonly isShown: boolean;
}

interface StyleWrite {
  readonly property: string;
  readonly isPlaced: boolean;
}

const ROW_HEIGHT = 68;
const SECOND_ROW_HEIGHT = 92;

const FIRST_VIEW: HighlightView = { top: '', height: '', isShown: false };
const ON_FIRST: HighlightView = { top: '0px', height: '68px', isShown: true };
const ON_SECOND: HighlightView = {
  top: '68px',
  height: '92px',
  isShown: true,
};

const list = () => (
  <RowList>
    <li>
      <h3>{Row.First}</h3>
    </li>
    <li>
      <h3>{Row.Second}</h3>
    </li>
  </RowList>
);

const placeRow = (name: Row, top: number, height: number): void => {
  const row = screen.getByText(name).closest('li');
  Object.defineProperties(row, {
    offsetTop: { value: top },
    offsetHeight: { value: height },
  });
};

const renderList = (): HTMLElement => {
  const { container } = render(list());
  placeRow(Row.First, 0, ROW_HEIGHT);
  placeRow(Row.Second, ROW_HEIGHT, SECOND_ROW_HEIGHT);
  return container.querySelector('.row-highlight') as HTMLElement;
};

const viewOf = (highlight: HTMLElement): HighlightView => ({
  top: highlight.style.getPropertyValue('--row-top'),
  height: highlight.style.getPropertyValue('--row-height'),
  isShown: highlight.hasAttribute('data-shown'),
});

const enter = (name: Row, pointerType: PointerType = PointerType.Mouse) =>
  fireEvent.pointerOver(screen.getByText(name), { pointerType });

const leaveList = () => fireEvent.pointerLeave(screen.getByRole('list'));

const writesDuring = (
  highlight: HTMLElement,
  action: () => void,
): ReadonlyArray<StyleWrite> => {
  const write = highlight.style.setProperty.bind(highlight.style);
  const spy = vi
    .spyOn(highlight.style, 'setProperty')
    .mockImplementation((property, value) => {
      write(property, value);
      return highlight.hasAttribute('data-placed');
    });
  action();
  return spy.mock.calls.map(([property], index) => ({
    property,
    isPlaced: Boolean(spy.mock.results[index]?.value),
  }));
};

describe('RowList, the highlight on a row (index-home R-04)', () => {
  it.each([PointerType.Mouse, PointerType.Pen])(
    'a %s on a part of a row shows the highlight with the position and the height of that row',
    (pointer) => {
      const highlight = renderList();
      expect(viewOf(highlight)).toEqual(FIRST_VIEW);
      enter(Row.Second, pointer);
      expect(viewOf(highlight)).toEqual(ON_SECOND);
    },
  );

  it('a pointer that goes to a different row takes the highlight with it', () => {
    const highlight = renderList();
    enter(Row.First);
    expect(viewOf(highlight)).toEqual(ON_FIRST);
    enter(Row.Second);
    expect(viewOf(highlight)).toEqual(ON_SECOND);
  });

  it('a pointer that leaves the list hides the highlight, which keeps its position', () => {
    const highlight = renderList();
    enter(Row.Second);
    leaveList();
    expect(viewOf(highlight)).toEqual({ ...ON_SECOND, isShown: false });
  });

  it('a pointer on the list and on no row changes nothing', () => {
    const highlight = renderList();
    fireEvent.pointerOver(screen.getByRole('list'), {
      pointerType: PointerType.Mouse,
    });
    expect(viewOf(highlight)).toEqual(FIRST_VIEW);
    enter(Row.First);
    fireEvent.pointerOver(screen.getByRole('list'), {
      pointerType: PointerType.Mouse,
    });
    expect(viewOf(highlight)).toEqual(ON_FIRST);
  });
});

describe('RowList, the movement of the highlight (index-home R-04)', () => {
  it('out of view, it gets its position with its transitions stopped, and they run again before it shows', () => {
    const highlight = renderList();
    highlight.style.opacity = '0';
    expect(writesDuring(highlight, () => enter(Row.Second))).toEqual([
      { property: '--row-top', isPlaced: true },
      { property: '--row-height', isPlaced: true },
    ]);
    expect(highlight.hasAttribute('data-placed')).toBe(false);
  });

  it('reads the geometry of the highlight while the transitions are stopped, so the browser applies the position first', () => {
    const highlight = renderList();
    highlight.style.opacity = '0';
    const statesAtRead = vi.fn(() => [
      highlight.hasAttribute('data-placed'),
      highlight.style.getPropertyValue('--row-top'),
    ]);
    vi.spyOn(highlight, 'getBoundingClientRect').mockImplementation(() => {
      statesAtRead();
      return new DOMRect();
    });
    enter(Row.Second);
    expect(statesAtRead.mock.results.map(({ value }) => value)).toEqual([
      [true, '68px'],
    ]);
  });

  it('shown, it moves with its transitions, also when its opacity is still 0 at the start of its fade', () => {
    const highlight = renderList();
    enter(Row.First);
    highlight.style.opacity = '0';
    expect(
      writesDuring(highlight, () => enter(Row.Second)).map(
        ({ isPlaced }) => isPlaced,
      ),
    ).toEqual([false, false]);
  });

  it('in view in part, after the pointer left, it moves with its transitions from where it is', () => {
    const highlight = renderList();
    enter(Row.First);
    leaveList();
    highlight.style.opacity = '0.4';
    expect(
      writesDuring(highlight, () => enter(Row.Second)).map(
        ({ isPlaced }) => isPlaced,
      ),
    ).toEqual([false, false]);
  });
});

describe('RowList and a touch (index-home R-06)', () => {
  it('a touch on a row shows no highlight', () => {
    const highlight = renderList();
    enter(Row.First, PointerType.Touch);
    expect(viewOf(highlight)).toEqual(FIRST_VIEW);
  });
});

describe('RowList in the page (index-home R-08, R-15, I-03)', () => {
  it('holds one empty highlight, hidden from a screen reader and out of the tab order, before the list of its rows', () => {
    const highlight = renderList();
    expect(highlight.getAttributeNames().toSorted()).toEqual([
      'aria-hidden',
      'class',
    ]);
    expect(highlight.getAttribute('aria-hidden')).toBe('true');
    expect(highlight.childNodes).toHaveLength(0);
    const rows = screen.getByRole('list');
    expect(highlight.nextElementSibling).toBe(rows);
    expect(rows.tagName).toBe('OL');
    expect(rows.getAttribute('role')).toBe('list');
    expect(classesOf(highlight.parentElement)).toEqual(['relative', 'isolate']);
  });

  it('holds its rows in the HTML of the server, with no style', () => {
    const html = renderToStaticMarkup(list());
    expect(html).toContain(Row.First);
    expect(html).toContain(Row.Second);
    expect(html).not.toContain('style=');
    expect(html).not.toContain('data-shown');
  });
});
