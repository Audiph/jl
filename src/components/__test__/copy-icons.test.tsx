import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { classesOf } from '../../__test__/helpers/classes';
import { CopyIcons } from '../copy-icons';

const SHOWN_ICON: ReadonlyArray<string> = [
  'col-start-1',
  'row-start-1',
  'transition-icon',
  'duration-200',
  'ease-out',
];
const HIDDEN_ICON: ReadonlyArray<string> = [
  ...SHOWN_ICON,
  'opacity-0',
  'motion-safe:scale-50',
  'motion-safe:blur-xs',
];

const renderIcons = (isCopied: boolean): Element | null =>
  render(<CopyIcons isCopied={isCopied} />).container.firstElementChild;

describe('CopyIcons (index-home R-05, R-12)', () => {
  it('holds the copy icon and the check, inline SVG of 16px in the colour of the text, in one box that a screen reader does not read', () => {
    const box = renderIcons(false);
    expect(box?.getAttribute('aria-hidden')).toBe('true');
    expect(classesOf(box)).toEqual(['grid', 'size-4']);
    expect(
      Array.from(box?.children ?? [], (icon) => [
        icon.tagName,
        icon.getAttribute('viewBox'),
        icon.getAttribute('fill'),
        icon.getAttribute('stroke'),
        icon.getAttribute('stroke-width'),
        icon.querySelectorAll('rect').length,
      ]),
    ).toEqual([
      ['svg', '0 0 16 16', 'none', 'currentColor', '1.5', 1],
      ['svg', '0 0 16 16', 'none', 'currentColor', '1.8', 0],
    ]);
  });

  it.each([
    { state: 'at rest', isCopied: false, classes: [SHOWN_ICON, HIDDEN_ICON] },
    { state: 'copied', isCopied: true, classes: [HIDDEN_ICON, SHOWN_ICON] },
  ])(
    '$state, the icon that does not show has opacity 0, and a scale of 0.5 and a blur only where motion is allowed, and each changes in 200ms on --ease-out',
    ({ isCopied, classes }) => {
      expect(
        Array.from(renderIcons(isCopied)?.children ?? [], classesOf),
      ).toEqual(classes);
    },
  );
});
