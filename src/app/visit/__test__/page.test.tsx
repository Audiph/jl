import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import VisitPage from '../page';

vi.mock('next/headers', () => ({ cookies: async () => ({ size: 0 }) }));

describe('the visit page', () => {
  it('shows how many cookies came with the request', async () => {
    render(await VisitPage());
    expect(screen.getByText('0')).toBeTruthy();
  });
});
