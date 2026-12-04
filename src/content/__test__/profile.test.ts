import { describe, expect, it } from 'vitest';
import { insecureOrMalformed } from '../../__test__/helpers/urls';
import { PROFILE, ProfileUrl } from '../profile';

describe('the profile', () => {
  it('names Jeff Lagarde, in the Philippines, at UTC+8', () => {
    expect(PROFILE).toEqual({
      name: 'Jeff Lagarde',
      country: 'the Philippines',
      timeZone: 'UTC+8',
    });
  });
});

describe('the GitHub and LinkedIn URLs (R-08)', () => {
  it('are the two of the earlier site', () => {
    expect(ProfileUrl.GitHub).toBe('https://github.com/Audiph');
    expect(ProfileUrl.LinkedIn).toBe(
      'https://www.linkedin.com/in/marc-joseph-lagarde-198652172/',
    );
  });
});

describe('the URLs of the profile (I-06)', () => {
  it('each starts with https:// and is a URL', () => {
    expect(insecureOrMalformed(Object.values(ProfileUrl))).toEqual([]);
  });

  it.each([['http://github.com/Audiph'], ['https://exa mple.com']])(
    'a copy with %s fails',
    (url) => {
      expect(insecureOrMalformed([...Object.values(ProfileUrl), url])).toEqual([
        url,
      ]);
    },
  );
});
