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
import { childClassesOf, classesOf } from '../../__test__/helpers/classes';
import { ContactText } from '../../copy';
import { CONTACT_ADDRESS } from '../../site';
import { COPIED_MS, CopyAddress } from '../copy-address';
import { COPY_BUTTON } from '../contact-block';
import { buttonVariants } from '../ui/button';

const ONE_SECOND_MS = 1_000;
const REPLACED_CLASSES: ReadonlyArray<string> = [
  'border-transparent',
  'border-border',
  'bg-input/30',
  'hover:bg-input/50',
  'gap-1',
];
const HIDDEN_ICON: ReadonlyArray<string> = [
  'opacity-0',
  'motion-safe:scale-50',
  'motion-safe:blur-xs',
];
const ICON_AT_REST: ReadonlyArray<string> = [
  'col-start-1',
  'row-start-1',
  'transition-icon',
  'duration-200',
  'ease-out',
];

enum Icon {
  Copy = 'copy',
  Check = 'check',
}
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
      buttonClass={COPY_BUTTON}
    />,
  );

const buttonOf = (): HTMLElement => screen.getByRole('button');
const statusOf = (): HTMLElement => screen.getByRole('status');

const iconsOf = (): ReadonlyArray<SVGElement> =>
  Array.from(buttonOf().querySelectorAll('svg'));

const shownIcons = (): ReadonlyArray<Icon> =>
  iconsOf()
    .filter((icon) => !classesOf(icon).includes('opacity-0'))
    .map((icon) =>
      icon.querySelector('rect') === null ? Icon.Check : Icon.Copy,
    );

const shownLabels = (): ReadonlyArray<string | null> =>
  Array.from(buttonOf().querySelectorAll('span > span'))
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
    expect(shownIcons()).toEqual([Icon.Check]);
    expect(statusOf().textContent).toBe(ContactText.Copied);
    expect(classesOf(statusOf().firstElementChild)).toEqual(['sr-only']);
  });

  it('goes back to Copy address after 2 seconds, and empties the status', async () => {
    clipboardThat(resolving);
    renderButton();
    await click();
    advance(COPIED_MS - 1);
    expect(shownLabels()).toEqual([ContactText.Copied]);
    expect(shownIcons()).toEqual([Icon.Check]);
    advance(1);
    expect(shownLabels()).toEqual([ContactText.CopyAddress]);
    expect(shownIcons()).toEqual([Icon.Copy]);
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
    const labels = () => Array.from(buttonOf().querySelectorAll('span > span'));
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
      expect(classesOf(statusOf().firstElementChild)).toEqual([
        'mt-2',
        'block',
      ]);
      expect(shownLabels()).toEqual([ContactText.CopyAddress]);
      expect(shownIcons()).toEqual([Icon.Copy]);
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

  it('a second refusal empties the status and writes the line again, in a new node', async () => {
    clipboardThat(refusing);
    renderButton();
    await click();
    const first = statusOf().firstElementChild;
    fireEvent.click(buttonOf());
    expect(statusOf().textContent).toBe('');
    await settle();
    expect(statusOf().textContent).toBe(ContactText.CopyRefused);
    expect(statusOf().firstElementChild).not.toBe(first);
    expect(first?.isConnected).toBe(false);
  });

  it('a second copy writes Copied in a new node', async () => {
    clipboardThat(resolving);
    renderButton();
    await click();
    const first = statusOf().firstElementChild;
    await click();
    expect(statusOf().textContent).toBe(ContactText.Copied);
    expect(first?.isConnected).toBe(false);
  });

  it('a refused click at 1 second after a copy shows Copy address and the line, and nothing changes at 2 seconds', async () => {
    const clipboard = clipboardThat(resolving);
    renderButton();
    await click();
    advance(ONE_SECOND_MS);
    clipboard.writeText.mockImplementation(refusing);
    await click();
    expect(shownLabels()).toEqual([ContactText.CopyAddress]);
    expect(shownIcons()).toEqual([Icon.Copy]);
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
        buttonClass={COPY_BUTTON}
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

describe('the copy column takes its width from the button (home-sections R-09)', () => {
  it('starts its column from no width and lets it grow, so the refusal line does not widen it', () => {
    renderButton();
    expect(classesOf(buttonOf().parentElement)).toEqual(
      expect.arrayContaining(['grow', 'basis-0']),
    );
  });

  it('keeps the label on one line, so the column is never narrower than the button', () => {
    renderButton();
    expect(classesOf(buttonOf())).toContain('whitespace-nowrap');
  });
});

describe('a long press on the copy button', () => {
  it('cannot have its label selected, so a long press on a phone presses the button', () => {
    renderButton();
    expect(classesOf(buttonOf())).toContain('select-none');
  });
});

describe('the look and the press of the copy button (index-home R-21, R-28)', () => {
  it('COPY_BUTTON is the outline variant in the size sm, with the edge, the fills, the distances and the label of the note in place of the generated ones', () => {
    expect(COPY_BUTTON.split(' ').toSorted()).toEqual(
      buttonVariants({ variant: 'outline', size: 'sm' })
        .split(' ')
        .filter((name) => !REPLACED_CLASSES.includes(name))
        .concat(
          'gap-2',
          'border-input',
          'bg-background',
          'pr-3',
          'pl-2.5',
          'text-foreground',
          'hover:bg-muted',
        )
        .toSorted(),
    );
    expect(COPY_BUTTON.split(' ')).toContain('h-8');
  });

  it('writes the class it is given before its hydration class', () => {
    render(
      <CopyAddress
        copyLabel={ContactText.CopyAddress}
        copiedLabel={ContactText.Copied}
        refusedLine={ContactText.CopyRefused}
        buttonClass="a-class"
      />,
    );
    expect(classesOf(buttonOf())).toEqual(['a-class', 'visible']);
  });

  it('is a native button of type button with the slot of the rules with no layer, with the class that ContactBlock computes on the server (look-home D1)', () => {
    renderButton();
    expect(buttonOf().getAttribute('type')).toBe('button');
    expect(buttonOf().getAttribute('data-slot')).toBe('button');
    expect(classesOf(buttonOf())).toEqual([
      ...COPY_BUTTON.split(' '),
      'visible',
    ]);
  });

  it('keeps the push class of the generated button, which a rule of globals.css replaces, and has no scale class of its own', () => {
    renderButton();
    const classes = classesOf(buttonOf());
    expect(
      classes.filter((name) => name.endsWith(':translate-y-px')),
    ).toHaveLength(1);
    expect(classes.filter((name) => name.includes('scale'))).toEqual([]);
    expect(classes.filter((name) => name.includes('primary-hover'))).toEqual(
      [],
    );
  });

  it('keeps its two labels in one grid cell, each from the left edge, so Copied changes no width and is adjacent to the check', () => {
    renderButton();
    const cell = buttonOf().lastElementChild;
    expect(classesOf(cell)).toEqual(['grid']);
    expect(childClassesOf(cell)).toEqual([
      ['col-start-1', 'row-start-1', 'justify-self-start'],
      ['col-start-1', 'row-start-1', 'justify-self-start', 'invisible'],
    ]);
  });

  it('writes its status line in --muted-foreground, 8px below the button', async () => {
    clipboardThat(refusing);
    renderButton();
    await click();
    removeClipboard();
    expect(classesOf(statusOf())).toEqual(['text-muted-foreground']);
    expect(statusOf().previousElementSibling).toBe(buttonOf());
    expect(classesOf(statusOf().firstElementChild)).toContain('mt-2');
  });

  it('does not print, and its status line does not print (index-home R-14)', () => {
    renderButton();
    expect(classesOf(buttonOf().parentElement)).toContain('print:hidden');
    expect(buttonOf().parentElement?.contains(statusOf())).toBe(true);
  });
});

describe('the two icons of the copy button (index-home R-05, R-12)', () => {
  it('are inline SVG of 16px in the colour of the label, one above the other, before the label and hidden from a screen reader', () => {
    renderButton();
    const box = buttonOf().firstElementChild;
    expect(box?.getAttribute('aria-hidden')).toBe('true');
    expect(classesOf(box)).toEqual(['grid', 'size-4']);
    expect(Array.from(box?.children ?? [])).toEqual(iconsOf());
    expect(
      iconsOf().map((icon) => [
        icon.getAttribute('viewBox'),
        icon.getAttribute('fill'),
        icon.getAttribute('stroke'),
        icon.getAttribute('stroke-width'),
      ]),
    ).toEqual([
      ['0 0 16 16', 'none', 'currentColor', '1.5'],
      ['0 0 16 16', 'none', 'currentColor', '1.8'],
    ]);
  });

  it('the hidden one has opacity 0, and a scale of 0.5 and a blur only where motion is allowed, and each changes in 200ms on --ease-out', () => {
    renderButton();
    expect(iconsOf().map(classesOf)).toEqual([
      ICON_AT_REST,
      [...ICON_AT_REST, ...HIDDEN_ICON],
    ]);
  });
});
