import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { focusTargetWithSpies, TargetTag } from '../../__test__/helpers/focus';
import { LinkLabel } from '../../copy';
import { MAIN_ID, Route } from '../../routes';
import { SkipLink } from '../skip-link';

const renderedSkipLink = () => {
  render(<SkipLink>{LinkLabel.SkipToContent}</SkipLink>);
  return screen.getByRole('link', { name: LinkLabel.SkipToContent });
};

const mainWithSpies = () => focusTargetWithSpies(MAIN_ID, TargetTag.Main);

describe('SkipLink (tokens R-04, backlog item 52 (c))', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', Route.Home);
  });

  afterEach(() => {
    document.body.replaceChildren();
  });

  it('keeps the address of main, so it operates before the script of the page runs', () => {
    expect(renderedSkipLink().getAttribute('href')).toBe(`#${MAIN_ID}`);
  });

  it('scrolls to main and gives it the focus, on each press', () => {
    const { target, scrollIntoView, focus } = mainWithSpies();
    const link = renderedSkipLink();
    fireEvent.click(link);
    fireEvent.click(link);
    expect(scrollIntoView).toHaveBeenCalledTimes(2);
    expect(focus).toHaveBeenCalledTimes(2);
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
    expect(document.activeElement).toBe(target);
  });

  it('makes no history entry and keeps the address, so Back from the next page shows this one', () => {
    mainWithSpies();
    const entries = window.history.length;
    const address = window.location.href;
    expect(fireEvent.click(renderedSkipLink())).toBe(false);
    expect(window.history.length).toBe(entries);
    expect(window.location.href).toBe(address);
  });

  it('leaves a click with a modifier key to the browser, which opens the link elsewhere', () => {
    const { target, scrollIntoView } = mainWithSpies();
    const link = renderedSkipLink();
    expect(fireEvent.click(link, { metaKey: true })).toBe(true);
    expect(scrollIntoView).not.toHaveBeenCalled();
    expect(document.activeElement).not.toBe(target);
  });
});
