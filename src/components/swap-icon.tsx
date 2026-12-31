import type { SVGProps } from 'react';

interface SwapIconProps extends Omit<
  SVGProps<SVGSVGElement>,
  'className' | 'viewBox'
> {
  readonly isShown: boolean;
}

export const SwapIcon = ({ isShown, children, ...drawing }: SwapIconProps) => (
  <svg
    viewBox="0 0 16 16"
    {...drawing}
    className={`col-start-1 row-start-1 transition-icon duration-200 ease-out${isShown ? '' : ' opacity-0 motion-safe:scale-50 motion-safe:blur-xs'}`}
  >
    {children}
  </svg>
);
