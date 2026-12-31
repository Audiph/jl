import type { SVGProps } from 'react';
import { SwapIcon } from './swap-icon';

interface CopyIconsProps {
  readonly isCopied: boolean;
}

const COPY_LINE_WIDTH = 1.5;
const CHECK_LINE_WIDTH = 1.8;
const LINE_DRAWING: SVGProps<SVGSVGElement> = {
  fill: 'none',
  stroke: 'currentColor',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
};

export const CHECK_PATH = 'M3 8.5l3.2 3.2L13 5';

export const CopyIcons = ({ isCopied }: CopyIconsProps) => (
  <span aria-hidden="true" className="grid size-4">
    <SwapIcon
      {...LINE_DRAWING}
      isShown={!isCopied}
      strokeWidth={COPY_LINE_WIDTH}
    >
      <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" />
      <path d="M10.5,5.5v-2a1,1,0,0,0,-1,-1h-6a1,1,0,0,0,-1,1v6a1,1,0,0,0,1,1h2" />
    </SwapIcon>
    <SwapIcon
      {...LINE_DRAWING}
      isShown={isCopied}
      strokeWidth={CHECK_LINE_WIDTH}
    >
      <path d={CHECK_PATH} />
    </SwapIcon>
  </span>
);
