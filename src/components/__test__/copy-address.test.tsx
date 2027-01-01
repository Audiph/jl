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
import {
  childClassesOf,
  classesOf,
  classListOf,
} from '../../__test__/helpers/classes';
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

  it('keeps both labels in one grid cell in both states, so the column keeps the width of the wider one', async () => {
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

const COPY_ADDRESS_WIDTH = 96;
const COPIED_WIDTH = 48;
const LARGER_TEXT = 2;

const columnOf = (): HTMLElement | null =>
  buttonOf().closest<HTMLElement>('.copy-column');
const isNarrow = (): boolean | undefined =>
  columnOf()?.hasAttribute('data-copied');
const slackOf = (): string | undefined =>
  columnOf()?.style.getPropertyValue('--copied-slack');

const giveLabelsWidths = (copyWidth: number, copiedWidth: number) => {
  const labels = buttonOf().querySelectorAll('span > span');
  Object.defineProperty(labels[0], 'offsetWidth', {
    value: copyWidth,
    configurable: true,
  });
  Object.defineProperty(labels[1], 'offsetWidth', {
    value: copiedWidth,
    configurable: true,
  });
};

describe('the width of the button with Copied (backlog item 53)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    removeClipboard();
  });

  it('is narrower by the difference of the two labels while Copied shows, and no longer', async () => {
    clipboardThat(resolving);
    renderButton();
    giveLabelsWidths(COPY_ADDRESS_WIDTH, COPIED_WIDTH);
    expect(isNarrow()).toBe(false);
    await click();
    expect(isNarrow()).toBe(true);
    expect(slackOf()).toBe(`${COPY_ADDRESS_WIDTH - COPIED_WIDTH}px`);
    advance(COPIED_MS - 1);
    expect(isNarrow()).toBe(true);
    advance(1);
    expect(isNarrow()).toBe(false);
  });

  it('measures again on each click, so a change of the text size counts', async () => {
    clipboardThat(resolving);
    renderButton();
    giveLabelsWidths(COPY_ADDRESS_WIDTH, COPIED_WIDTH);
    await click();
    giveLabelsWidths(
      COPY_ADDRESS_WIDTH * LARGER_TEXT,
      COPIED_WIDTH * LARGER_TEXT,
    );
    await click();
    expect(slackOf()).toBe(
      `${(COPY_ADDRESS_WIDTH - COPIED_WIDTH) * LARGER_TEXT}px`,
    );
  });

  it('does not change when the browser refuses the copy', async () => {
    clipboardThat(refusing);
    renderButton();
    await click();
    expect(isNarrow()).toBe(false);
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

describe('the icons of the copy button (index-home R-12)', () => {
  it('are before the label', () => {
    renderButton();
    const box = buttonOf().firstElementChild;
    expect(Array.from(box?.children ?? [])).toEqual(iconsOf());
    expect(iconsOf()).toHaveLength(2);
  });
});

describe('the look and the press of the copy button (index-home R-21, R-28)', () => {
  it('COPY_BUTTON is the outline variant in the size sm, with the edge, the fills, the distances and the label of the note in place of the generated ones', () => {
    expect(classListOf(COPY_BUTTON).toSorted()).toEqual(
      classListOf(buttonVariants({ variant: 'outline', size: 'sm' }))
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
    expect(classListOf(COPY_BUTTON)).toContain('h-8');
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
      ...classListOf(COPY_BUTTON),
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

  it('keeps its two labels in one grid cell, each from the left edge, so Copied is adjacent to the check', () => {
    renderButton();
    const cell = buttonOf().lastElementChild;
    expect(classesOf(cell)).toEqual(['copy-labels', 'grid']);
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
