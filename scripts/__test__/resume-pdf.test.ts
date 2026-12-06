import { describe, expect, it } from 'vitest';
import { Route } from '../../src/routes.ts';
import {
  pageText,
  RESUME_HTML,
  RESUME_PAGE,
  RESUME_PDF,
  RESUME_PDF_FILE,
  RESUME_STAMP,
  sha256,
  stampJson,
} from '../resume-pdf.ts';

const LEADING_SLASH = /^\//;
const EMPTY_SHA256 =
  'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';

const BUILT_PAGE = [
  '<!DOCTYPE html><html lang="en"><head><meta charSet="utf-8"/>',
  '<title>Jeff Lagarde</title>',
  '<link rel="canonical" href="https://www.j-l.dev/resume"/>',
  '<script src="/_next/static/chunks/build-id-abc.js" async=""></script>',
  '</head><body><header><nav><a href="/">Jeff Lagarde</a></nav></header>',
  '<div id="smooth-wrapper"><div id="smooth-content">',
  '<main id="content" tabindex="-1"><h1 class="text-title">Jeff Lagarde</h1>',
  '<p>Mary&#x27;s Land Farm<!-- -->, <!-- -->built at Tempo &amp; more</p>',
  '<style>.hidden{display:none}</style>',
  '<template data-dgst="NEXT">a hidden fallback</template>',
  '<p>\n   two   lines\n</p>',
  '<script>self.__next_f.push([1,"build 2026-12"])</script></main>',
  '<footer><p>© 2026 Jeff Lagarde.</p></footer></div></div></body></html>',
].join('');

describe('the two file names (I-05)', () => {
  it('RESUME_PDF_FILE is the file at the path of Route.ResumePdf, and RESUME_PAGE is Route.Resume', () => {
    expect(RESUME_PDF_FILE).toBe(Route.ResumePdf.replace(LEADING_SLASH, ''));
    expect(RESUME_PAGE).toBe(Route.Resume);
  });

  it('puts the page in out/, the PDF in public/ and the stamp in src/content/', () => {
    expect([RESUME_HTML, RESUME_PDF, RESUME_STAMP]).toEqual([
      'out/resume.html',
      'public/jeff-lagarde-resume.pdf',
      'src/content/resume-pdf.json',
    ]);
  });
});

describe('the text of the page (I-01)', () => {
  it('keeps the title and main, decodes the entities, and puts one space for each run of spaces', () => {
    expect(pageText(BUILT_PAGE)).toBe(
      "Jeff Lagarde Jeff Lagarde Mary's Land Farm, built at Tempo & more two lines",
    );
  });

  it('leaves out the header, the footer with its year, the scripts, the styles and the templates', () => {
    const text = pageText(BUILT_PAGE);
    expect(
      [
        'nav',
        '©',
        '2026',
        'build-id',
        'display:none',
        'hidden fallback',
      ].filter((part) => text.includes(part)),
    ).toEqual([]);
  });

  it('does not change when only the markup changes', () => {
    const remarked = BUILT_PAGE.replace(
      '<h1 class="text-title">',
      '<h1 class="text-title other" data-new="1">',
    ).replace('<!-- -->, <!-- -->', ', ');
    expect(pageText(remarked)).toBe(pageText(BUILT_PAGE));
  });

  it('changes when one word of main changes', () => {
    expect(pageText(BUILT_PAGE.replace('built at', 'made at'))).not.toBe(
      pageText(BUILT_PAGE),
    );
  });

  it('decodes a decimal and a named reference, and keeps an unknown one', () => {
    expect(
      pageText('<title>&#8217;&quot;&lt;&gt;&nbsp;&apos;&unknown;</title>'),
    ).toBe('’"<> \'&unknown;');
  });

  it('is empty for a page with no title and no main', () => {
    expect(pageText('<html><body><p>text</p></body></html>')).toBe('');
  });
});

describe('the stamp (I-01)', () => {
  it('hashes the PDF with SHA-256 in hex', () => {
    expect(sha256(new Uint8Array())).toBe(EMPTY_SHA256);
  });

  it('is JSON with the two keys, text first, and a last new line', () => {
    const json = stampJson({ text: 'Jeff Lagarde', pdf: EMPTY_SHA256 });
    expect(JSON.parse(json)).toEqual({
      text: 'Jeff Lagarde',
      pdf: EMPTY_SHA256,
    });
    expect(json).toBe(
      `{\n  "text": "Jeff Lagarde",\n  "pdf": "${EMPTY_SHA256}"\n}\n`,
    );
  });
});
