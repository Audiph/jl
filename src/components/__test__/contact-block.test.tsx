import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { classesOf } from '../../__test__/helpers/classes';
import { LEAD_TEXT } from '../../__test__/helpers/look';
import { ProfileUrl } from '../../content/profile';
import { ContactText, LinkLabel } from '../../copy';
import { Route } from '../../routes';
import { CONTACT_ADDRESS, CONTACT_MAILTO } from '../../site';
import { ContactBlock } from '../contact-block';

describe('ContactBlock (studies R-06, home-sections R-07)', () => {
  it('has the body, the address as a mailto: link in type-heading, the copy button, then GitHub, LinkedIn and Résumé', () => {
    const { container } = render(<ContactBlock />);
    expect(screen.getByText(ContactText.Body).tagName).toBe('P');
    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(
      screen
        .getAllByRole('link')
        .map((link) => [link.textContent, link.getAttribute('href')]),
    ).toEqual([
      [CONTACT_ADDRESS, CONTACT_MAILTO],
      [`${LinkLabel.GitHub}↗`, ProfileUrl.GitHub],
      [`${LinkLabel.LinkedIn}↗`, ProfileUrl.LinkedIn],
      [LinkLabel.Resume, Route.Resume],
    ]);
    expect(
      classesOf(
        screen.getByRole('link', { name: CONTACT_ADDRESS }).parentElement,
      ),
    ).toContain('type-heading');
    expect(
      Array.from(container.querySelectorAll('*')).filter(
        (element) => element.id !== '',
      ),
    ).toEqual([]);
  });

  it('holds no heading and no section: its reader gives both', () => {
    const { container } = render(<ContactBlock />);
    expect(within(container).queryByRole('heading')).toBeNull();
    expect(container.querySelector('section')).toBeNull();
  });

  it('has the body in type-lead, then 32px below the address and the copy button, 24px apart and 12px apart when they wrap, on one baseline, then 24px below the three links, 24px apart (look-home R-02)', () => {
    const { container } = render(<ContactBlock />);
    const [body, row, links] = Array.from(container.children);
    expect(classesOf(body)).toEqual(LEAD_TEXT);
    expect(classesOf(row)).toEqual([
      'mt-8',
      'flex',
      'flex-wrap',
      'items-baseline',
      'gap-x-6',
      'gap-y-3',
    ]);
    expect(classesOf(links)).toEqual(['mt-6', 'flex', 'flex-wrap', 'gap-6']);
  });
});
