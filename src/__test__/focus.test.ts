import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  FOCUS_TARGET_TAB_INDEX,
  focusWithoutScroll,
  isModifiedClick,
  routeFocusId,
  samePageTargetId,
} from '../focus';
import { MAIN_ID, Route, SectionId } from '../routes';

const NO_KEYS = {
  metaKey: false,
  ctrlKey: false,
  shiftKey: false,
  altKey: false,
};
const STUDY_PATH = '/work/ravel';
const MISSING_ID = 'no-such-element';

const targetWithId = (id: string): HTMLElement => {
  const target = document.createElement('section');
  target.id = id;
  target.tabIndex = FOCUS_TARGET_TAB_INDEX;
  document.body.append(target);
  return target;
};

afterEach(() => {
  document.body.replaceChildren();
});

describe('routeFocusId (Next 34)', () => {
  it('gives main after a change of route with no hash', () => {
    expect(routeFocusId('')).toBe(MAIN_ID);
  });

  it.each([SectionId.Work, SectionId.Contact])(
    'gives the section of the hash #%s, and not main',
    (id) => {
      expect(routeFocusId(`#${id}`)).toBe(id);
    },
  );
});

describe('samePageTargetId (Next 34)', () => {
  it.each([
    [Route.Work, SectionId.Work],
    [Route.Contact, SectionId.Contact],
  ])('gives the section of %s on the home page', (href, id) => {
    expect(samePageTargetId(href, Route.Home)).toBe(id);
  });

  it.each([Route.Work, Route.Contact])(
    'gives nothing for %s on a study, where the section is not on the page yet',
    (href) => {
      expect(samePageTargetId(href, STUDY_PATH)).toBeUndefined();
    },
  );

  it.each([Route.Home, Route.Resume])(
    'gives nothing for %s, a link with no hash',
    (href) => {
      expect(samePageTargetId(href, href)).toBeUndefined();
    },
  );
});

describe('isModifiedClick (Next 34)', () => {
  it('is false for a plain click or an Enter', () => {
    expect(isModifiedClick(NO_KEYS)).toBe(false);
  });

  it.each(['metaKey', 'ctrlKey', 'shiftKey', 'altKey'])(
    'is true with %s, which opens the link elsewhere',
    (key) => {
      expect(isModifiedClick({ ...NO_KEYS, [key]: true })).toBe(true);
    },
  );
});

describe('focusWithoutScroll (Next 34)', () => {
  it('focuses the element of the id and asks the browser not to scroll', () => {
    const target = targetWithId(SectionId.Work);
    const focus = vi.spyOn(target, 'focus');
    focusWithoutScroll(SectionId.Work);
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
    expect(document.activeElement).toBe(target);
  });

  it('does nothing when no element has the id', () => {
    targetWithId(SectionId.Work);
    focusWithoutScroll(MISSING_ID);
    expect(document.activeElement).toBe(document.body);
  });
});
