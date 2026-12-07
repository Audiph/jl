import { describe, expect, it } from 'vitest';
import {
  CONTACT_ADDRESS,
  CONTACT_MAILTO,
  siteAddress,
  SITE_URL,
} from '../site';

describe('the contact address', () => {
  it('is a mailto: link to the address shown as text', () => {
    const address = new URL(CONTACT_MAILTO);
    expect(address.protocol).toBe('mailto:');
    expect(address.pathname).toBe(CONTACT_ADDRESS);
  });
});

describe('an address on the site (launch-meta R-06, R-07)', () => {
  it('is the canonical address with the path', () => {
    expect(siteAddress('/')).toBe(`${SITE_URL}/`);
    expect(siteAddress('/work/ravel')).toBe(`${SITE_URL}/work/ravel`);
  });
});
