export const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

export const errorAnnotation = (title: string, message: string): string =>
  `::error title=${title}::${message}`;
