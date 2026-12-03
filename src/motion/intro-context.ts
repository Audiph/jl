import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react';

export interface IntroFlag {
  readonly played: boolean;
  readonly markPlayed: () => void;
}

export const IntroContext = createContext<IntroFlag>({
  played: false,
  markPlayed: () => undefined,
});

export const useIntroFlag = (): IntroFlag => {
  const [played, setPlayed] = useState(false);
  const markPlayed = useCallback(() => setPlayed(true), []);
  return useMemo(() => ({ played, markPlayed }), [played, markPlayed]);
};

export const useIntro = (): IntroFlag => useContext(IntroContext);
