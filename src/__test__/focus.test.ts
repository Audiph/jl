import { afterEach, describe, expect, it, vi } from 'vitest';
import { StudySlug } from '../content/studies';
import {
  focusFirstWithoutScroll,
  isModifiedClick,
  movesFocus,
  routeFocusIds,
  samePageTargetId,
} from '../focus';
import { MAIN_ID, Route, SectionId, studyRoute } from '../routes';
import { focusTargetWithId, TargetTag } from './helpers/focus';

const NO_KEYS = {
  metaKey: false,
  ctrlKey: false,
  shiftKey: false,
  altKey: false,
};
const STUDY_PATH = studyRoute(StudySlug.Ravel);
const MISSING_ID = 'no-such-element';

afterEach(() => {
  document.body.replaceChildren();
});

describe('routeFocusIds (Next 34)', () => {
  it('gives main after a change of route with no hash', () => {
    expect(routeFocusIds('')).toEqual([MAIN_ID]);
  });

  it.each([SectionId.Work, SectionId.Contact])(
    'gives the section of the hash #%s first, then main',
    (id) => {
      expect(routeFocusIds(`#${id}`)).toEqual([id, MAIN_ID]);
    },
  );
});

describe('movesFocus (Next 34)', () => {
  it('moves the focus after a change of route by a link', () => {
    expect(movesFocus(Route.Home, STUDY_PATH, undefined)).toBe(true);
  });

  it('moves no focus on the first render, or a render on the same route', () => {
    expect(movesFocus(Route.Home, Route.Home, undefined)).toBe(false);
  });

  it('moves no focus after Back or Forward to the route', () => {
    expect(movesFocus(STUDY_PATH, Route.Home, Route.Home)).toBe(false);
  });

  it('moves the focus when Back or Forward went to another route than the one shown', () => {
    expect(movesFocus(Route.Home, STUDY_PATH, Route.Home)).toBe(true);
  });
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

  it.each(Object.keys(NO_KEYS))(
    'is true with %s, which opens the link elsewhere',
    (key) => {
      expect(isModifiedClick({ ...NO_KEYS, [key]: true })).toBe(true);
    },
  );
});

describe('focusFirstWithoutScroll (Next 34)', () => {
  it('focuses the element of the first id and asks the browser not to scroll', () => {
    const target = focusTargetWithId(SectionId.Work);
    const focus = vi.spyOn(target, 'focus');
    focusFirstWithoutScroll([SectionId.Work, MAIN_ID]);
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
    expect(document.activeElement).toBe(target);
  });

  it('focuses main when no element has the id of the hash', () => {
    const main = focusTargetWithId(MAIN_ID, TargetTag.Main);
    focusFirstWithoutScroll(routeFocusIds(`#${MISSING_ID}`));
    expect(document.activeElement).toBe(main);
  });

  it('does nothing when no element has any of the ids', () => {
    focusTargetWithId(SectionId.Work);
    focusFirstWithoutScroll([MISSING_ID]);
    expect(document.activeElement).toBe(document.body);
  });
});
