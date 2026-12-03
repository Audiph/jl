import { describe, expect, it } from 'vitest';
import { countWords, HeroText, splitWords, wordCountLabel } from '../copy';

const HEADLINE_WORDS = 13;
const THREE = 3;

describe('the word count of a dimension line', () => {
  it('counts the 13 words of the headline', () => {
    expect(countWords(HeroText.Headline)).toBe(HEADLINE_WORDS);
  });

  it('counts words split by any run of spaces, and ignores the spaces at the ends', () => {
    expect(countWords('  one\ttwo \n three ')).toBe(THREE);
  });

  it('splits a text into its words, with no empty word for the spaces (motion-foundation R-12)', () => {
    expect(splitWords('  one\ttwo \n three ')).toEqual(['one', 'two', 'three']);
    expect(splitWords('   ')).toEqual([]);
  });

  it('counts no word in an empty text', () => {
    expect(countWords('   ')).toBe(0);
  });

  it('labels a count with the word "words"', () => {
    expect(wordCountLabel(HEADLINE_WORDS)).toBe('13 words');
  });
});
