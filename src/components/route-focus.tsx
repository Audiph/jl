'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { focusFirstWithoutScroll, movesFocus, routeFocusIds } from '../focus';

const useRouteFocus = (): void => {
  const pathname = usePathname();
  const shown = useRef(pathname);
  const traversedTo = useRef<string | undefined>(undefined);

  useEffect(() => {
    const noteTraversal = () => {
      traversedTo.current = window.location.pathname;
    };
    window.addEventListener('popstate', noteTraversal);
    return () => window.removeEventListener('popstate', noteTraversal);
  }, []);

  useEffect(() => {
    const moves = movesFocus(shown.current, pathname, traversedTo.current);
    shown.current = pathname;
    traversedTo.current = undefined;
    if (moves) focusFirstWithoutScroll(routeFocusIds(window.location.hash));
  }, [pathname]);
};

export const RouteFocus = () => {
  useRouteFocus();
  return null;
};
