import { describe, expect, it } from 'vitest';
import { EDUCATION } from '../education';

describe('the education (resume R-06, D9)', () => {
  it('is BS Computer Engineering, AMA Computer College, 2019', () => {
    expect(EDUCATION).toEqual({
      degree: 'BS Computer Engineering',
      school: 'AMA Computer College',
      year: 2019,
    });
  });
});
