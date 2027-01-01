import { vi } from 'vitest';

export interface LocalFontOptions {
  readonly src: string;
  readonly weight: string;
  readonly variable: string;
  readonly adjustFontFallback?: boolean;
  readonly fallback?: ReadonlyArray<string>;
}

export interface LoadedFont {
  readonly className: string;
  readonly variable: string;
}

export const localFontMock = vi.fn((options: LocalFontOptions): LoadedFont => ({
  className: `class${options.variable}`,
  variable: `variable${options.variable}`,
}));
