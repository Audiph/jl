import { render, screen } from '@testing-library/react';
import { classesOf } from '../../__test__/helpers/classes';
import { describe, expect, it } from 'vitest';
import { Button } from '../button';

const HREF = 'mailto:someone@example.com';
const UNCONDITIONAL_SCALE = /(^|\s)(active:)?scale-/;

const renderedButton = () => {
  render(<Button href={HREF}>Write to me</Button>);
  return screen.getByRole('link', { name: 'Write to me' });
};

describe('Button (R-07)', () => {
  it('is a link to its href, named by its text', () => {
    expect(renderedButton().getAttribute('href')).toBe(HREF);
  });

  it('has the ink fill, and ink-800 on hover, at least 44px high', () => {
    const fill = renderedButton().firstElementChild;
    expect(fill).not.toBeNull();
    expect(classesOf(fill)).toEqual(
      expect.arrayContaining([
        'bg-primary',
        'text-primary-foreground',
        'group-hover:bg-primary-hover',
        'min-h-11',
      ]),
    );
  });

  it('changes its fill on a push when motion is reduced, in place of the scale', () => {
    const fill = renderedButton().firstElementChild;
    expect(classesOf(fill)).toContain(
      'motion-reduce:group-active:bg-primary-hover',
    );
  });

  it('scales on a push only when motion is allowed', () => {
    const classes = classesOf(renderedButton());
    expect(classes).toContain('motion-safe:active:scale-97');
    expect(classes).toContain('motion-safe:transition-transform');
    expect(classes.filter((name) => UNCONDITIONAL_SCALE.test(name))).toEqual(
      [],
    );
  });
});
