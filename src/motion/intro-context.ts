import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

export interface IntroFlag {
  readonly played: ReadonlySet<string>;
  readonly markPlayed: (route: string) => void;
}

const NONE_PLAYED: ReadonlySet<string> = new Set();

export const IntroContext = createContext<IntroFlag>({
  played: NONE_PLAYED,
  markPlayed: () => undefined,
});

const withRoute = (
  played: ReadonlySet<string>,
  route: string,
): ReadonlySet<string> =>
  played.has(route) ? played : new Set([...played, route]);

export const useIntroFlag = (): IntroFlag => {
  const [played, setPlayed] = useState(NONE_PLAYED);
  const markPlayed = useCallback(
    (route: string) => setPlayed((current) => withRoute(current, route)),
    [],
  );
  return useMemo(() => ({ played, markPlayed }), [played, markPlayed]);
};

export const useIntro = (): IntroFlag => useContext(IntroContext);

export const useIntroPlay = (route: string): boolean => {
  const { played, markPlayed } = useIntro();
  const [plays] = useState(() => !played.has(route));

  useEffect(() => {
    if (plays) markPlayed(route);
  }, [plays, markPlayed, route]);

  return plays;
};
