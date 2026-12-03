import { vi } from 'vitest';
import { MediaQuery } from '../../settings';

export interface MediaQueries {
  readonly answerAs: (query: MediaQuery, matches: boolean) => void;
  readonly change: (query: MediaQuery, matches: boolean) => void;
}

const CHANGE = 'change';

export const fakeMediaQueries = (
  initial: Readonly<Record<MediaQuery, boolean>>,
): MediaQueries => {
  const answers = new Map<string, boolean>(Object.entries(initial));
  const lists = new Map(
    Object.values(MediaQuery).map((query) => [
      query,
      Object.defineProperties(new EventTarget(), {
        media: { value: query },
        matches: { get: () => answers.get(query) ?? false },
      }),
    ]),
  );
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: MediaQuery) => lists.get(query)),
  );
  const answerAs = (query: MediaQuery, matches: boolean): void => {
    answers.set(query, matches);
  };
  return {
    answerAs,
    change: (query, matches) => {
      answerAs(query, matches);
      lists
        .get(query)
        ?.dispatchEvent(
          Object.assign(new Event(CHANGE), { matches, media: query }),
        );
    },
  };
};
