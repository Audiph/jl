import { describe, expect, it } from 'vitest';
import { SITE_URL } from '../../site';
import sitemap, { dynamic } from '../sitemap';

describe('the sitemap (launch-meta R-06)', () => {
  it('lists the five public pages at their canonical addresses: /, the three studies, /resume', () => {
    expect(sitemap()).toEqual([
      { url: `${SITE_URL}/` },
      { url: `${SITE_URL}/work/continue` },
      { url: `${SITE_URL}/work/marys-land-farm` },
      { url: `${SITE_URL}/work/ravel` },
      { url: `${SITE_URL}/resume` },
    ]);
  });

  it('gives no lastModified, changeFrequency or priority', () => {
    expect(sitemap().flatMap((entry) => Object.keys(entry))).toEqual(
      Array.from({ length: sitemap().length }, () => 'url'),
    );
  });

  it('is static, which an export needs', () => {
    expect(dynamic).toBe('force-static');
  });
});
