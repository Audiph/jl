import { describe, expect, it, vi } from 'vitest';

const fakes = vi.hoisted(() => ({
  gsap: { name: 'gsap' },
  ScrollTrigger: { name: 'ScrollTrigger' },
  CustomEase: { name: 'CustomEase' },
  ScrollSmoother: { name: 'ScrollSmoother' },
}));

vi.mock('gsap', () => ({ gsap: fakes.gsap, default: fakes.gsap }));
vi.mock('gsap/ScrollTrigger', () => ({ ScrollTrigger: fakes.ScrollTrigger }));
vi.mock('gsap/CustomEase', () => ({ CustomEase: fakes.CustomEase }));
vi.mock('gsap/ScrollSmoother', () => ({
  ScrollSmoother: fakes.ScrollSmoother,
}));

const { loadCore, loadSmoother } = await import('../load');

describe('the modules of GSAP load with import() (motion-foundation R-01)', () => {
  it('loadCore gives the core, ScrollTrigger and CustomEase', async () => {
    expect(await loadCore()).toEqual({
      gsap: fakes.gsap,
      ScrollTrigger: fakes.ScrollTrigger,
      CustomEase: fakes.CustomEase,
    });
  });

  it('loadSmoother gives ScrollSmoother', async () => {
    expect(await loadSmoother()).toBe(fakes.ScrollSmoother);
  });
});
