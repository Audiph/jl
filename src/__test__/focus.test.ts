import { afterEach, describe, expect, it, vi } from 'vitest';
import { StudySlug } from '../content/studies';
import {
  changesAddress,
  focusFirstWithoutScroll,
  isModifiedClick,
  routeFocusIds,
  samePageTargetId,
  scrollAndFocus,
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

  it.each([SectionId.Work, SectionId.Lab, SectionId.Contact])(
    'gives the section of the hash #%s first, then main',
    (id) => {
      expect(routeFocusIds(`#${id}`)).toEqual([id, MAIN_ID]);
    },
  );
});

describe('samePageTargetId (Next 34)', () => {
  it('gives the section of the link Work on the home page', () => {
    expect(samePageTargetId(Route.Work, Route.Home)).toBe(SectionId.Work);
  });

  it('gives the section of the link Lab on the home page (index-lab R-01)', () => {
    expect(samePageTargetId(Route.Lab, Route.Home)).toBe(SectionId.Lab);
  });

  it('gives nothing for the link Work on a study, where the section is not on the page yet', () => {
    expect(samePageTargetId(Route.Work, STUDY_PATH)).toBeUndefined();
  });

  it.each([Route.Home, Route.Resume])(
    'gives nothing for %s, a link with no hash',
    (href) => {
      expect(samePageTargetId(href, href)).toBeUndefined();
    },
  );
});

describe('changesAddress (backlog item 52 (a))', () => {
  const addressOf = (path: string) => `https://jl.test${path}`;

  it.each(['/', '/#lab', '/?utm_source=linkedin', '/?utm_source=x#work'])(
    'is true for the link Work at %s',
    (path) => {
      expect(changesAddress(Route.Work, addressOf(path))).toBe(true);
    },
  );

  it('is false for the link Work at /#work', () => {
    expect(changesAddress(Route.Work, addressOf('/#work'))).toBe(false);
  });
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

describe('scrollAndFocus (backlog item 52)', () => {
  it('scrolls to the element, then focuses it with no second scroll', () => {
    const scrollIntoView = vi.fn();
    const main = Object.assign(focusTargetWithId(MAIN_ID, TargetTag.Main), {
      scrollIntoView,
    });
    const focus = vi.spyOn(main, 'focus');
    scrollAndFocus(MAIN_ID);
    expect(scrollIntoView).toHaveBeenCalledBefore(focus);
    expect(focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true });
  });

  it('does nothing when no element has the id', () => {
    focusTargetWithId(SectionId.Work);
    scrollAndFocus(MISSING_ID);
    expect(document.activeElement).toBe(document.body);
  });
});
