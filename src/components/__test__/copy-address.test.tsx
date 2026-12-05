import { act, fireEvent, render, screen } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  type Mock,
  vi,
} from 'vitest';
import { classesOf } from '../../__test__/helpers/classes';
import { ContactText } from '../../copy';
import { CONTACT_ADDRESS } from '../../site';
import {
  COPIED_MS,
  CopyAddress,
  CopyStatus,
  type CopyView,
  copyText,
  expired,
  settled,
  started,
} from '../copy-address';

const ONE_SECOND_MS = 1_000;
const CLIPBOARD = 'clipboard';
const REFUSED = new Error('Write permission denied.');

interface FakeClipboard {
  readonly writeText: Mock;
}

const clipboardThat = (answer: () => Promise<void>): FakeClipboard => {
  const clipboard = { writeText: vi.fn(answer) };
  Object.defineProperty(navigator, CLIPBOARD, {
    value: clipboard,
    configurable: true,
  });
  return clipboard;
};

const resolving = () => Promise.resolve();
const refusing = () => Promise.reject(REFUSED);

const removeClipboard = () => {
  Reflect.deleteProperty(navigator, CLIPBOARD);
};

const renderButton = () =>
  render(
    <CopyAddress
      copyLabel={ContactText.CopyAddress}
      copiedLabel={ContactText.Copied}
      refusedLine={ContactText.CopyRefused}
    />,
  );

const buttonOf = (): HTMLElement => screen.getByRole('button');
const statusOf = (): HTMLElement => screen.getByRole('status');

const shownLabels = (): ReadonlyArray<string | null> =>
  Array.from(buttonOf().querySelectorAll('span span'))
    .filter((label) => !classesOf(label).includes('invisible'))
    .map((label) => label.textContent);

const settle = () => act(async () => undefined);

const click = async () => {
  fireEvent.click(buttonOf());
  await settle();
};

const advance = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });

describe('CopyAddress, a copy (home-sections R-08)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    removeClipboard();
  });

  it('writes the address to the clipboard, shows Copied, and tells a screen reader Copied', async () => {
    const clipboard = clipboardThat(resolving);
    renderButton();
    await click();
    expect(clipboard.writeText).toHaveBeenCalledWith(CONTACT_ADDRESS);
    expect(shownLabels()).toEqual([ContactText.Copied]);
    expect(statusOf().textContent).toBe(ContactText.Copied);
    expect(classesOf(statusOf().firstElementChild)).toEqual(['sr-only']);
  });

  it('goes back to Copy address after 2 seconds, and empties the status', async () => {
    clipboardThat(resolving);
    renderButton();
    await click();
    advance(COPIED_MS - 1);
    expect(shownLabels()).toEqual([ContactText.Copied]);
    advance(1);
    expect(shownLabels()).toEqual([ContactText.CopyAddress]);
    expect(statusOf().textContent).toBe('');
    expect(COPIED_MS).toBe(2_000);
  });

  it('a second click at 1 second copies again, empties the status and writes it again, and keeps Copied until 3 seconds', async () => {
    const clipboard = clipboardThat(resolving);
    renderButton();
    await click();
    advance(ONE_SECOND_MS);
    fireEvent.click(buttonOf());
    expect(statusOf().textContent).toBe('');
    expect(shownLabels()).toEqual([ContactText.Copied]);
    await settle();
    expect(clipboard.writeText).toHaveBeenCalledTimes(2);
    expect(statusOf().textContent).toBe(ContactText.Copied);
    advance(COPIED_MS - 1);
    expect(shownLabels()).toEqual([ContactText.Copied]);
    advance(1);
    expect(shownLabels()).toEqual([ContactText.CopyAddress]);
    expect(statusOf().textContent).toBe('');
  });

  it('keeps both labels in one grid cell, so the button has the width of the wider one in both states', async () => {
    clipboardThat(resolving);
    renderButton();
    const labels = () => Array.from(buttonOf().querySelectorAll('span span'));
    const cells = () =>
      labels().map((label) =>
        classesOf(label).filter((name) => name.endsWith('-start-1')),
      );
    expect(labels().map((label) => label.textContent)).toEqual([
      ContactText.CopyAddress,
      ContactText.Copied,
    ]);
    expect(cells()).toEqual([
      ['col-start-1', 'row-start-1'],
      ['col-start-1', 'row-start-1'],
    ]);
    expect(classesOf(labels()[0]?.parentElement)).toContain('grid');
    await click();
    expect(labels().map((label) => label.textContent)).toEqual([
      ContactText.CopyAddress,
      ContactText.Copied,
    ]);
    expect(cells()).toHaveLength(2);
  });

  it('stops its timer when it unmounts', async () => {
    clipboardThat(resolving);
    const { unmount } = renderButton();
    await click();
    expect(vi.getTimerCount()).toBe(1);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('CopyAddress, a refusal (home-sections R-09)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    removeClipboard();
  });

  it.each([
    ['no navigator.clipboard', removeClipboard],
    ['a write that is refused', () => clipboardThat(refusing)],
  ])(
    'with %s, shows the refusal line, holds it in the status, and keeps the label',
    async (_condition, arrange) => {
      arrange();
      renderButton();
      await click();
      expect(statusOf().textContent).toBe(ContactText.CopyRefused);
      expect(statusOf().children).toHaveLength(0);
      expect(shownLabels()).toEqual([ContactText.CopyAddress]);
    },
  );

  it('keeps the line until the next click, and a click that copies removes it', async () => {
    const clipboard = clipboardThat(refusing);
    renderButton();
    await click();
    advance(COPIED_MS * 2);
    expect(statusOf().textContent).toBe(ContactText.CopyRefused);
    clipboard.writeText.mockImplementation(resolving);
    await click();
    expect(statusOf().textContent).toBe(ContactText.Copied);
    expect(shownLabels()).toEqual([ContactText.Copied]);
  });

  it('a second refusal empties the status and writes the line again', async () => {
    clipboardThat(refusing);
    renderButton();
    await click();
    fireEvent.click(buttonOf());
    expect(statusOf().textContent).toBe('');
    await settle();
    expect(statusOf().textContent).toBe(ContactText.CopyRefused);
  });

  it('a refused click at 1 second after a copy shows Copy address and the line, and nothing changes at 2 seconds', async () => {
    const clipboard = clipboardThat(resolving);
    renderButton();
    await click();
    advance(ONE_SECOND_MS);
    clipboard.writeText.mockImplementation(refusing);
    await click();
    expect(shownLabels()).toEqual([ContactText.CopyAddress]);
    expect(statusOf().textContent).toBe(ContactText.CopyRefused);
    expect(vi.getTimerCount()).toBe(0);
    advance(COPIED_MS * 2);
    expect(shownLabels()).toEqual([ContactText.CopyAddress]);
    expect(statusOf().textContent).toBe(ContactText.CopyRefused);
  });
});

describe('CopyAddress before hydration (home-sections R-10)', () => {
  it('the server render hides the button, which keeps its space, and holds the empty status', () => {
    const html = renderToStaticMarkup(
      <CopyAddress
        copyLabel={ContactText.CopyAddress}
        copiedLabel={ContactText.Copied}
        refusedLine={ContactText.CopyRefused}
      />,
    );
    const buttonClasses = (
      html.match(/<button[^>]*class="([^"]*)"/)?.[1] ?? ''
    ).split(' ');
    expect(buttonClasses).toContain('invisible');
    expect(buttonClasses).not.toContain('visible');
    expect(html).toContain('role="status"');
    expect(html).toMatch(/<p role="status"[^>]*><\/p>/);
  });

  it('a hydrated button is visible', () => {
    renderButton();
    expect(classesOf(buttonOf())).toContain('visible');
    expect(classesOf(buttonOf())).not.toContain('invisible');
  });
});

describe('the look and the press of the copy button (home-sections R-11)', () => {
  it('is a button of type button, with a 1px edge in --input, its text in --primary, and a minimum height of 44px', () => {
    renderButton();
    const face = buttonOf().firstElementChild;
    expect(buttonOf().getAttribute('type')).toBe('button');
    expect(classesOf(face)).toEqual(
      expect.arrayContaining([
        'border',
        'border-input',
        'text-primary',
        'min-h-11',
      ]),
    );
    expect(classesOf(face).filter((name) => name.startsWith('bg-'))).toEqual(
      [],
    );
  });

  it('changes the edge and the text to --primary-hover on hover in 150ms on ease, and on press under reduced motion', () => {
    renderButton();
    expect(classesOf(buttonOf().firstElementChild)).toEqual(
      expect.arrayContaining([
        'transition-colors',
        'duration-150',
        'ease-standard',
        'group-hover:border-primary-hover',
        'group-hover:text-primary-hover',
        'motion-reduce:group-active:border-primary-hover',
        'motion-reduce:group-active:text-primary-hover',
      ]),
    );
  });

  it('scales to 0.97 on press in 150ms on --ease-out, only where motion is allowed', () => {
    renderButton();
    expect(classesOf(buttonOf())).toEqual(
      expect.arrayContaining([
        'group',
        'motion-safe:transition-transform',
        'motion-safe:active:scale-97',
        'duration-150',
        'ease-out',
      ]),
    );
  });
});

describe('the steps of a copy', () => {
  const copiedView: CopyView = {
    attempt: 1,
    copied: true,
    status: CopyStatus.Copied,
  };

  it('a start empties the status and keeps the label', () => {
    expect(started(2)(copiedView)).toEqual({
      attempt: 2,
      copied: true,
      status: CopyStatus.None,
    });
  });

  it('a result applies only to the latest attempt', () => {
    expect(settled(2, CopyStatus.Refused)(started(2)(copiedView))).toEqual({
      attempt: 2,
      copied: false,
      status: CopyStatus.Refused,
    });
    expect(settled(1, CopyStatus.Refused)(started(2)(copiedView))).toEqual(
      started(2)(copiedView),
    );
  });

  it('the end of the 2 seconds clears the label and the status', () => {
    expect(expired(copiedView)).toEqual({
      attempt: 1,
      copied: false,
      status: CopyStatus.None,
    });
  });

  it('copyText refuses with no clipboard, and turns a write into Copied or Refused', async () => {
    expect(await copyText(undefined, CONTACT_ADDRESS)).toBe(CopyStatus.Refused);
    const clipboard = { writeText: vi.fn(resolving) } as unknown as Clipboard;
    expect(await copyText(clipboard, CONTACT_ADDRESS)).toBe(CopyStatus.Copied);
    const refused = { writeText: vi.fn(refusing) } as unknown as Clipboard;
    expect(await copyText(refused, CONTACT_ADDRESS)).toBe(CopyStatus.Refused);
  });
});
