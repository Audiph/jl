import { render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MotionContext } from '../../motion/motion-context';
import { asModules, fakeCore } from '../../motion/__test__/helpers/fake-gsap';
import { EntranceForm } from '../../motion/settings';
import { SectionId } from '../../routes';
import { Entrance, EntranceElement } from '../entrance';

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

  it('gives that section an entrance when it is below the screen and GSAP is ready', () => {
    vi.stubGlobal('innerHeight', VIEWPORT_HEIGHT);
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
