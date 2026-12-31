'use client';

import {
  type PointerEvent,
  type PointerEventHandler,
  type ReactNode,
  type RefObject,
  useRef,
} from 'react';
import { PointerType } from './pointer-type';

enum RowProperty {
  Top = '--row-top',
  Height = '--row-height',
}

enum HighlightState {
  Shown = 'data-shown',
  Placed = 'data-placed',
}

interface RowHighlight {
  readonly highlight: RefObject<HTMLDivElement | null>;
  readonly showOnRow: PointerEventHandler<HTMLElement>;
  readonly hide: () => void;
}

interface RowListProps {
  readonly children: ReactNode;
}

const HIDDEN_OPACITY = '0';

const rowBelow = (event: PointerEvent<HTMLElement>): HTMLElement | null =>
  event.pointerType !== PointerType.Touch && event.target instanceof Element
    ? event.target.closest('li')
    : null;

const isOutOfView = (element: HTMLElement): boolean =>
  !element.hasAttribute(HighlightState.Shown) &&
  getComputedStyle(element).opacity === HIDDEN_OPACITY;

const useRowHighlight = (): RowHighlight => {
  const highlight = useRef<HTMLDivElement>(null);
  const showOnRow = (event: PointerEvent<HTMLElement>) => {
    const row = rowBelow(event);
    const element = highlight.current;
    if (row === null || element === null) return;
    const { offsetTop, offsetHeight } = row;
    element.toggleAttribute(HighlightState.Placed, isOutOfView(element));
    element.style.setProperty(RowProperty.Top, `${offsetTop}px`);
    element.style.setProperty(RowProperty.Height, `${offsetHeight}px`);
    element.getBoundingClientRect();
    element.removeAttribute(HighlightState.Placed);
    element.setAttribute(HighlightState.Shown, '');
  };
  const hide = () => highlight.current?.removeAttribute(HighlightState.Shown);
  return { highlight, showOnRow, hide };
};

export const RowList = ({ children }: RowListProps) => {
  const { highlight, showOnRow, hide } = useRowHighlight();
  return (
    <div className="relative isolate">
      <div ref={highlight} aria-hidden="true" className="row-highlight" />
      <ol role="list" onPointerOver={showOnRow} onPointerLeave={hide}>
        {children}
      </ol>
    </div>
  );
};
