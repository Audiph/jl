import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { classesOf } from '../../__test__/helpers/classes';
import { ProfileUrl } from '../../content/profile';
import { ContactText, LinkLabel } from '../../copy';
import { Route } from '../../routes';
import { CONTACT_ADDRESS, CONTACT_MAILTO } from '../../site';
import { ContactBlock } from '../contact-block';

const renderBlock = (): HTMLElement => render(<ContactBlock />).container;

describe('ContactBlock (index-home R-11)', () => {
  it('has the body, the address as a mailto: link, the copy button, then Résumé, GitHub and LinkedIn', () => {
    const container = renderBlock();
    expect(screen.getByText(ContactText.Body).tagName).toBe('P');
    expect(
      Array.from(container.querySelectorAll('a, button'), (control) => [
        control.tagName,
        control.getAttribute('href'),
      ]),
    ).toEqual([
      ['A', CONTACT_MAILTO],
      ['BUTTON', null],
      ['A', Route.Resume],
      ['A', ProfileUrl.GitHub],
      ['A', ProfileUrl.LinkedIn],
    ]);
    expect(screen.getAllByRole('link').map((link) => link.textContent)).toEqual(
      [
        CONTACT_ADDRESS,
        LinkLabel.Resume,
        `${LinkLabel.GitHub}↗`,
        `${LinkLabel.LinkedIn}↗`,
      ],
    );
    expect(container.querySelectorAll('*[id]')).toHaveLength(0);
  });

  it('holds no heading and no section: its reader gives both', () => {
    const container = renderBlock();
    expect(within(container).queryByRole('heading')).toBeNull();
    expect(container.querySelector('section')).toBeNull();
  });
});

describe('the look of ContactBlock (index-home R-20, R-28)', () => {
  it('is quiet text: the body at the measure, 16px below it the address and the copy button, 12px apart on one line and when they wrap, and 20px below them the links, 20px apart', () => {
    const block = renderBlock().firstElementChild;
    expect(classesOf(block)).toEqual(['text-muted-foreground']);
    expect(Array.from(block?.children ?? [], classesOf)).toEqual([
      ['max-w-measure', 'text-pretty'],
      ['mt-4', 'flex', 'flex-wrap', 'items-start', 'gap-3'],
      ['mt-5', 'flex', 'flex-wrap', 'gap-5'],
    ]);
  });

  it('has the address at weight 500 in --foreground, in a box of the height of the button', () => {
    renderBlock();
    expect(
      classesOf(
        screen.getByRole('link', { name: CONTACT_ADDRESS }).parentElement,
      ),
    ).toEqual([
      'flex',
      'min-h-8',
      'items-center',
      'font-medium',
      'wrap-anywhere',
      'text-foreground',
    ]);
  });
});

describe('a print of ContactBlock (index-home R-14)', () => {
  it('has the address, and neither the copy button nor its line', () => {
    renderBlock();
    const hidden = [screen.getByRole('button'), screen.getByRole('status')].map(
      (part) => part.closest('.print\\:hidden'),
    );
    expect(hidden[0]).not.toBeNull();
    expect(hidden[1]).toBe(hidden[0]);
    expect(
      screen
        .getByRole('link', { name: CONTACT_ADDRESS })
        .closest('.print\\:hidden'),
    ).toBeNull();
  });
});
