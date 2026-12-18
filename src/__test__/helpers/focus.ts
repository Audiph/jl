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
