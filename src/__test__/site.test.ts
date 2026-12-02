import { describe, expect, it } from 'vitest';
import { CONTACT_ADDRESS, CONTACT_MAILTO } from '../site';

describe('the contact address', () => {
  it('is a mailto: link to the address shown as text', () => {
    expect(CONTACT_MAILTO).toBe(`mailto:${CONTACT_ADDRESS}`);
    expect(new URL(CONTACT_MAILTO).protocol).toBe('mailto:');
  });
});
