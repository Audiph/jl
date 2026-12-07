import { describe, expect, it } from 'vitest';
import { SITE_URL } from '../../site';
import robots, { dynamic } from '../robots';

describe('robots.txt (launch-meta R-07)', () => {
  it('lets each crawler read each page, and gives the address of the sitemap', () => {
    expect(robots()).toEqual({
      rules: { userAgent: '*', allow: '/' },
      sitemap: `${SITE_URL}/sitemap.xml`,
    });
  });

  it('is static, which an export needs', () => {
    expect(dynamic).toBe('force-static');
  });
});
