import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Container } from '../container';

describe('Container', () => {
  it('holds its content in the page width, with the gutter of a phone and of a laptop', () => {
    render(
      <Container>
        <p>inside</p>
      </Container>,
    );
    const container = screen.getByText('inside').parentElement;
    expect(Array.from(container?.classList ?? [])).toEqual(
      expect.arrayContaining(['max-w-page', 'mx-auto', 'px-6', 'md:px-12']),
    );
  });
});
