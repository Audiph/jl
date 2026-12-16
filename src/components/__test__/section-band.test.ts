import { describe, expect, it } from 'vitest';
import { classListOf } from '../../__test__/helpers/classes';
import { FIRST_SCREEN_BAND, SECTION_BAND } from '../section-band';

const SECTION_PADDING_PREFIX = /(^|:)py-/;
const BOTTOM_PADDING_PREFIX = /(^|:)pb-/;
const TOP_PADDING_PREFIX = /(^|:)pt-/;

const bottomOf = (band: string): ReadonlyArray<string> =>
  classListOf(band).filter((name) => BOTTOM_PADDING_PREFIX.test(name));

const topOf = (band: string): ReadonlyArray<string> =>
  classListOf(band).filter((name) => TOP_PADDING_PREFIX.test(name));

const sectionBottom = (band: string): ReadonlyArray<string> =>
  classListOf(band).map((name) =>
    name.replace(
      SECTION_PADDING_PREFIX,
      (_match, prefix: string) => `${prefix}pb-`,
    ),
  );

describe('the padding of a first screen (look-pages R-01, I-03)', () => {
  it('is 96px above, and 128px from 1,024px', () => {
    expect(topOf(FIRST_SCREEN_BAND)).toEqual(['pt-24', 'lg:pt-32']);
  });

  it('is the padding of a section below: 80px, 112px from 768px and 144px from 1,024px', () => {
    expect(bottomOf(FIRST_SCREEN_BAND)).toEqual(sectionBottom(SECTION_BAND));
    expect(bottomOf(FIRST_SCREEN_BAND)).toEqual([
      'pb-20',
      'md:pb-28',
      'lg:pb-36',
    ]);
  });

  it('holds no class but its padding above and below', () => {
    expect(classListOf(FIRST_SCREEN_BAND).toSorted()).toEqual(
      [...topOf(FIRST_SCREEN_BAND), ...bottomOf(FIRST_SCREEN_BAND)].toSorted(),
    );
  });
});
