import { describe, expect, it } from 'vitest';
import { errorAnnotation, messageOf } from '../report.ts';

describe('the error message of a script', () => {
  it('is the message of an Error, and the text of anything else', () => {
    expect(messageOf(new Error('ENOSPC'))).toBe('ENOSPC');
    expect(messageOf('a thrown text')).toBe('a thrown text');
  });

  it('is written as a GitHub error annotation with its title', () => {
    expect(errorAnnotation('R-12', 'the PDF is stale')).toBe(
      '::error title=R-12::the PDF is stale',
    );
  });
});
