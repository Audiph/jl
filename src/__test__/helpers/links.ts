export const currentLinkTexts = (
  links: ReadonlyArray<HTMLElement>,
): ReadonlyArray<string | null> =>
  links
    .filter((link) => link.getAttribute('aria-current') === 'page')
    .map((link) => link.textContent);
