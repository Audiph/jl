import type { Metadata } from 'next';

export enum SocialKey {
  OpenGraph = 'openGraph',
  Twitter = 'twitter',
}

export const socialKeysOf = (metadata: Metadata): ReadonlyArray<SocialKey> =>
  Object.values(SocialKey).filter((key) => Object.hasOwn(metadata, key));
