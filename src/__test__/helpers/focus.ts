import { vi } from 'vitest';
import { FOCUS_TARGET_TAB_INDEX } from '../../focus';

export enum TargetTag {
  Main = 'main',
  Section = 'section',
}

export const focusTargetWithId = (
  id: string,
  tag: TargetTag = TargetTag.Section,
  parent: HTMLElement = document.body,
): HTMLElement => {
  const target = document.createElement(tag);
  target.id = id;
  target.tabIndex = FOCUS_TARGET_TAB_INDEX;
  parent.append(target);
  return target;
};

export const focusTargetWithSpies = (
  id: string,
  tag: TargetTag = TargetTag.Section,
) => {
  const scrollIntoView = vi.fn();
  const target = Object.assign(focusTargetWithId(id, tag), { scrollIntoView });
  return { target, scrollIntoView, focus: vi.spyOn(target, 'focus') };
};
