import type { ReactNode } from 'react';

interface SwapIconProps {
  readonly isShown: boolean;
  readonly lineWidth: number;
  readonly children: ReactNode;
}

interface CopyIconsProps {
  readonly isCopied: boolean;
}

const COPY_LINE_WIDTH = 1.5;
const CHECK_LINE_WIDTH = 1.8;
const HIDDEN_ICON = ' opacity-0 motion-safe:scale-50 motion-safe:blur-xs';

const SwapIcon = ({ isShown, lineWidth, children }: SwapIconProps) => (
  <svg
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth={lineWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={`col-start-1 row-start-1 transition-icon duration-200 ease-out${isShown ? '' : HIDDEN_ICON}`}
  >
    {children}
  </svg>
);

export const CopyIcons = ({ isCopied }: CopyIconsProps) => (
  <span aria-hidden="true" className="grid size-4">
    <SwapIcon isShown={!isCopied} lineWidth={COPY_LINE_WIDTH}>
      <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" />
      <path d="M10.5,5.5v-2a1,1,0,0,0,-1,-1h-6a1,1,0,0,0,-1,1v6a1,1,0,0,0,1,1h2" />
    </SwapIcon>
    <SwapIcon isShown={isCopied} lineWidth={CHECK_LINE_WIDTH}>
      <path d="M3 8.5l3.2 3.2L13 5" />
    </SwapIcon>
  </span>
);
