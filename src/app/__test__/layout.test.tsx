import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import RootLayout, { metadata } from '../layout';

describe('the root layout', () => {
  it('gives the document lang="en" and holds the page in its body', () => {
    expect(
      renderToStaticMarkup(
        <RootLayout>
          <main>the page</main>
        </RootLayout>,
      ),
    ).toBe(
      '<html lang="en"><head></head><body><main>the page</main></body></html>',
    );
  });

  it('gives the document the title Jeff Lagarde', () => {
    expect(metadata.title).toBe('Jeff Lagarde');
  });
});
