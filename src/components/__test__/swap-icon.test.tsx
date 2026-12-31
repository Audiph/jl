import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { classesOf } from '../../__test__/helpers/classes';
import { SwapIcon } from '../swap-icon';

const HIDDEN: ReadonlyArray<string> = [
  'opacity-0',
  'motion-safe:scale-50',
  'motion-safe:blur-xs',
];

const renderIcon = (isShown: boolean): Element | null =>
  render(
    <SwapIcon isShown={isShown} fill="currentColor">
      <path d="M0 0h16" />
    </SwapIcon>,
  ).container.firstElementChild;

describe('SwapIcon (index-lab R-17, R-18, R-35)', () => {
  it('draws its children in a grid of 16 with the drawing properties it gets', () => {
    const icon = renderIcon(true);
    expect(icon?.getAttribute('viewBox')).toBe('0 0 16 16');
    expect(icon?.getAttribute('fill')).toBe('currentColor');
    expect(icon?.querySelector('path')).not.toBeNull();
  });

  it('is hidden by its opacity, and by a scale and a blur only where motion is allowed', () => {
    const shown = classesOf(renderIcon(true));
    expect(shown.filter((name) => HIDDEN.includes(name))).toEqual([]);
    expect(classesOf(renderIcon(false))).toEqual([...shown, ...HIDDEN]);
  });
});
