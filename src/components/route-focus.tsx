'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { focusFirstWithoutScroll, routeFocusIds } from '../focus';

const useRouteFocus = (): void => {
  const pathname = usePathname();
  const shown = useRef(pathname);

  useEffect(() => {
    if (shown.current === pathname) return;
    shown.current = pathname;
    focusFirstWithoutScroll(routeFocusIds(window.location.hash));
  }, [pathname]);
};

export const RouteFocus = () => {
  useRouteFocus();
  return null;
};
