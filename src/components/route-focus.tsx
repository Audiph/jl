'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { focusWithoutScroll, routeFocusId } from '../focus';

export const RouteFocus = () => {
  const pathname = usePathname();
  const shown = useRef(pathname);

  useEffect(() => {
    if (shown.current === pathname) return;
    shown.current = pathname;
    focusWithoutScroll(routeFocusId(window.location.hash));
  }, [pathname]);

  return null;
};
