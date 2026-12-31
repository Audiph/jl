const STYLE_ATTRIBUTE = /style="[^"]*"/g;

export const styleAttributesOf = (html: string): ReadonlyArray<string> =>
  html.match(STYLE_ATTRIBUTE) ?? [];
