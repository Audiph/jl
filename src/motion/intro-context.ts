import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { IntroRoute } from '../routes';

export interface IntroFlag {
  readonly played: ReadonlySet<IntroRoute>;
  readonly markPlayed: (route: IntroRoute) => void;
}

const NONE_PLAYED: ReadonlySet<IntroRoute> = new Set();

export const IntroContext = createContext<IntroFlag>({
  played: NONE_PLAYED,
  markPlayed: () => undefined,
});

const withRoute = (
  played: ReadonlySet<IntroRoute>,
  route: IntroRoute,
): ReadonlySet<IntroRoute> =>
  played.has(route) ? played : new Set([...played, route]);

export const useIntroFlag = (): IntroFlag => {
  const [played, setPlayed] = useState(NONE_PLAYED);
  const markPlayed = useCallback(
    (route: IntroRoute) => setPlayed((current) => withRoute(current, route)),
    [],
  );
  return useMemo(() => ({ played, markPlayed }), [played, markPlayed]);
};

export const useIntro = (): IntroFlag => useContext(IntroContext);

export const useIntroPlay = (route: IntroRoute): boolean => {
  const { played, markPlayed } = useIntro();
  const [plays] = useState(() => !played.has(route));

  useEffect(() => {
    if (plays) markPlayed(route);
  }, [plays, markPlayed, route]);

  return plays;
};
