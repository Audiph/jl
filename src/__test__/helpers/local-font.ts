import { vi } from 'vitest';

export interface FontDeclaration {
  readonly prop: string;
  readonly value: string;
}

export interface LocalFontOptions {
  readonly src: string;
  readonly weight: string;
  readonly variable: string;
  readonly declarations?: ReadonlyArray<FontDeclaration>;
}

export interface LoadedFont {
  readonly className: string;
  readonly variable: string;
}

export const localFontMock = vi.fn((options: LocalFontOptions): LoadedFont => ({
  className: `class${options.variable}`,
  variable: `variable${options.variable}`,
}));
