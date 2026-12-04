const SECURE_SCHEME = 'https://';

export const insecureOrMalformed = (
  urls: ReadonlyArray<string>,
): ReadonlyArray<string> =>
  urls.filter((url) => !url.startsWith(SECURE_SCHEME) || !URL.canParse(url));
