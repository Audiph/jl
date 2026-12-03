import { act, render, renderHook } from '@testing-library/react';
import { useContext } from 'react';
import { describe, expect, it } from 'vitest';
import { IntroContext, useIntro, useIntroFlag } from '../intro-context';

describe('the intro flag (hero R-03)', () => {
  it('starts as not played, for each page load', () => {
    const { result } = renderHook(() => useIntroFlag());
    expect(result.current.played).toBe(false);
  });

  it('is played after markPlayed, and stays played', () => {
    const { result } = renderHook(() => useIntroFlag());
    act(() => result.current.markPlayed());
    expect(result.current.played).toBe(true);
    act(() => result.current.markPlayed());
    expect(result.current.played).toBe(true);
  });

  it('keeps the same value while nothing changes, so its consumers do not render again', () => {
    const { result, rerender } = renderHook(() => useIntroFlag());
    const first = result.current;
    rerender();
    expect(result.current).toBe(first);
  });

  it('with no provider, reads as not played, and markPlayed does nothing', () => {
    const { result } = renderHook(() => useIntro());
    expect(result.current.played).toBe(false);
    expect(() => result.current.markPlayed()).not.toThrow();
    expect(
      renderHook(() => useContext(IntroContext)).result.current.played,
    ).toBe(false);
  });

  it('useIntro reads the value of the nearest provider', () => {
    const markPlayed = () => undefined;
    const Reader = () => <p>{String(useIntro().played)}</p>;
    const { container } = render(
      <IntroContext value={{ played: true, markPlayed }}>
        <Reader />
      </IntroContext>,
    );
    expect(container.textContent).toBe('true');
  });
});
