'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef } from 'react';

const useRouteTop = (): void => {
  const pathname = usePathname();
  const shown = useRef(pathname);
  const traversedTo = useRef<string | null>(null);

  useEffect(() => {
    const keepTraversal = () => {
      traversedTo.current = window.location.pathname;
    };
    window.addEventListener('popstate', keepTraversal);
    return () => window.removeEventListener('popstate', keepTraversal);
  }, []);

  useLayoutEffect(() => {
    if (shown.current === pathname) return;
    const isTraversal = traversedTo.current === pathname;
    shown.current = pathname;
    traversedTo.current = null;
    if (!isTraversal && window.location.hash === '') window.scrollTo(0, 0);
  }, [pathname]);
};

export const RouteTop = () => {
  useRouteTop();
  return null;
};
