export const SITE_URL = 'https://www.j-l.dev';

export const siteAddress = (path: string): string =>
  new URL(path, SITE_URL).href;

export const CONTACT_ADDRESS = 'hello@j-l.dev';

export const CONTACT_MAILTO = `mailto:${CONTACT_ADDRESS}`;
