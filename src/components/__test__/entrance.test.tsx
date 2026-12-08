import { render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { classesOf } from '../../__test__/helpers/classes';
import { MotionContext } from '../../motion/motion-context';
import { asModules, fakeCore } from '../../motion/__test__/helpers/fake-gsap';
import { runFramesAtOnce } from '../../motion/__test__/helpers/frames';
import { EntranceElement, EntranceForm } from '../../motion/settings';
import { SectionId } from '../../routes';
import { Entrance } from '../entrance';

const VIEWPORT_HEIGHT = 900;

describe('Entrance (motion-foundation R-03, R-15)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders a section with the id it is given, around its children', () => {
    const { container } = render(
      <Entrance
        form={EntranceForm.Section}
        element={EntranceElement.Section}
        id={SectionId.Work}
      >
        <p>Body</p>
      </Entrance>,
    );
    const section = container.firstElementChild;
    expect(section?.tagName).toBe('SECTION');
    expect(section?.id).toBe(SectionId.Work);
    expect(section?.textContent).toBe('Body');
  });

  it('gives a section of the section form the hairline in --border at its top, and 32px above and below its content, 48px from md (home-sections R-13)', () => {
    const { container } = render(
      <Entrance form={EntranceForm.Section} element={EntranceElement.Section}>
        <p>Body</p>
      </Entrance>,
    );
    expect(classesOf(container.firstElementChild)).toEqual([
      'border-t',
      'border-border',
      'py-8',
      'md:py-12',
    ]);
  });

  it('gives an item of the work entry form no class (home-sections R-13)', () => {
    const { container } = render(
      <ol>
        <Entrance
          form={EntranceForm.WorkEntry}
          element={EntranceElement.ListItem}
        >
          <p>Entry</p>
        </Entrance>
      </ol>,
    );
    const item = container.querySelector('li');
    expect(item?.tagName).toBe('LI');
    expect(item?.getAttribute('class')).toBeNull();
  });

  it('gives that section an entrance when it is below the screen and GSAP is ready', () => {
    vi.stubGlobal('innerHeight', VIEWPORT_HEIGHT);
    runFramesAtOnce();
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      top: VIEWPORT_HEIGHT,
    } as DOMRect);
    const core = fakeCore();
    render(
      <MotionContext value={asModules(core)}>
        <Entrance
          form={EntranceForm.Section}
          element={EntranceElement.Section}
          id={SectionId.Work}
        >
          <p>Body</p>
        </Entrance>
      </MotionContext>,
    );
    expect(core.ScrollTrigger.create).toHaveBeenCalledWith(
      expect.objectContaining({
        trigger: document.getElementById(SectionId.Work),
      }),
    );
  });
});
