import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { classesOf } from '../../__test__/helpers/classes';
import { BrandThemeText, COAT_PRICE } from '../../copy';
import { BrandTheme } from '../brand-theme';

const BRAND_LABELS: ReadonlyArray<string> = [
  BrandThemeText.Mono,
  BrandThemeText.Warm,
  BrandThemeText.Bold,
];

const radiosOf = (): ReadonlyArray<HTMLInputElement> =>
  within(
    screen.getByRole('group', { name: 'Brand theme' }),
  ).getAllByRole<HTMLInputElement>('radio');

beforeEach(() => {
  render(<BrandTheme />);
});

describe('BrandTheme (index-lab R-05 to R-07, R-20)', () => {
  it('is a group "Brand theme" of three radio buttons with one name, the first one selected', () => {
    expect(
      BRAND_LABELS.map((name) => screen.getByRole('radio', { name })),
    ).toEqual(radiosOf());
    expect(new Set(radiosOf().map((radio) => radio.name)).size).toBe(1);
    expect(radiosOf().map((radio) => radio.checked)).toEqual([
      true,
      false,
      false,
    ]);
    expect(radiosOf().map((radio) => radio.value)).toEqual([
      'mono',
      'warm',
      'bold',
    ]);
  });

  it('does not keep the brand on a reload in Firefox', () => {
    expect(radiosOf().map((radio) => radio.autocomplete)).toEqual([
      'off',
      'off',
      'off',
    ]);
  });

  it('gives each radio button the width of its item and a height of 44px, and the ring to the item', () => {
    expect(
      radiosOf().filter(
        (radio) =>
          classesOf(radio).includes('h-11') &&
          classesOf(radio).includes('w-full') &&
          classesOf(radio.parentElement).includes(
            'has-focus-visible:outline-ring',
          ),
      ),
    ).toHaveLength(BRAND_LABELS.length);
  });

  it('has a second copy of the labels that no reader reads and no pointer hits', () => {
    const copy = document.querySelector('.lab-shop-highlight');
    expect(copy?.getAttribute('aria-hidden')).toBe('true');
    expect(classesOf(copy)).toContain('pointer-events-none');
    expect(
      Array.from(copy?.children ?? [], (label) => label.textContent),
    ).toEqual(BRAND_LABELS);
  });

  it('shows the coat, its price and "Add to bag", which is a picture of a button', () => {
    expect(screen.getByText(BrandThemeText.Product)).toBeTruthy();
    expect(COAT_PRICE).toBe('£120.00');
    expect(screen.getByText(COAT_PRICE)).toBeTruthy();
    const picture = screen.getByText(BrandThemeText.AddToBag);
    expect(picture.tagName).toBe('SPAN');
    expect(picture.hasAttribute('role')).toBe(false);
    expect(picture.hasAttribute('tabindex')).toBe(false);
    expect(screen.queryAllByRole('button')).toEqual([]);
  });
});
