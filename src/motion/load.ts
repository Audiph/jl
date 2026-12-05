export type Gsap = typeof import('gsap').gsap;
export type Timeline = ReturnType<Gsap['timeline']>;
export type ScrollTriggerClass =
  typeof import('gsap/ScrollTrigger').ScrollTrigger;
export type CustomEaseClass = typeof import('gsap/CustomEase').CustomEase;
export type ScrollSmootherClass =
  typeof import('gsap/ScrollSmoother').ScrollSmoother;
export type Smoother = InstanceType<ScrollSmootherClass>;
export type EaseFunction = ReturnType<CustomEaseClass['create']>;

export interface CoreModules {
  readonly gsap: Gsap;
  readonly ScrollTrigger: ScrollTriggerClass;
  readonly CustomEase: CustomEaseClass;
}

export const loadCore = async (): Promise<CoreModules> => {
  const [{ gsap }, { ScrollTrigger }, { CustomEase }] = await Promise.all([
    import('gsap'),
    import('gsap/ScrollTrigger'),
    import('gsap/CustomEase'),
  ]);
  return { gsap, ScrollTrigger, CustomEase };
};

export const loadSmoother = async (): Promise<ScrollSmootherClass> =>
  (await import('gsap/ScrollSmoother')).ScrollSmoother;
