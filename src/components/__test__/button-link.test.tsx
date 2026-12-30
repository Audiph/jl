import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { classesOf } from '../../__test__/helpers/classes';
import { ButtonLink } from '../button-link';
import { buttonVariants } from '../ui/button';

const HREF = 'mailto:someone@example.com';
const LABEL = 'Write to me';
const SLOT = 'button';

const renderedLink = (): HTMLElement => {
  render(<ButtonLink href={HREF}>{LABEL}</ButtonLink>);
  return screen.getByRole('link', { name: LABEL });
};

describe('ButtonLink (look-foundation R-03)', () => {
  it('is a link to its href, named by its text, with no role of a button', () => {
    const link = renderedLink();
    expect(link.tagName).toBe('A');
    expect(link.getAttribute('href')).toBe(HREF);
    expect(link.hasAttribute('role')).toBe(false);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('carries the slot of the button, so the rules with no layer find it', () => {
    expect(renderedLink().getAttribute('data-slot')).toBe(SLOT);
  });

  it('has the classes of the generated button in the default variant and size, 36px high, with 16px at each side in the place of 12px (index-foundation, the links and the button)', () => {
    const classes = classesOf(renderedLink());
    expect(classes.toSorted()).toEqual(
      buttonVariants({ size: 'default' })
        .split(' ')
        .map((name) => (name === 'px-3' ? 'px-4' : name))
        .toSorted(),
    );
    expect(classes).toEqual(expect.arrayContaining(['h-9', 'px-4']));
  });
});
