import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { classesOf } from '../../__test__/helpers/classes';
import { ProfileUrl } from '../../content/profile';
import { ContactText, LinkLabel } from '../../copy';
import { Route } from '../../routes';
import { CONTACT_ADDRESS, CONTACT_MAILTO } from '../../site';
import { ContactBlock } from '../contact-block';

describe('ContactBlock (studies R-06, home-sections R-07)', () => {
  it('has the body, the address as a mailto: link in text-heading, the copy button, then GitHub, LinkedIn and Résumé', () => {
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
    ).toContain('text-heading');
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
});
