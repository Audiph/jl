import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { classesOf } from '../../__test__/helpers/classes';
import { CAPTURES, SMALL_CAPTURES } from '../../content/captures';
import { StudySlug } from '../../content/studies';
import { Picture } from '../picture';

describe('Picture (index-home D3)', () => {
  it('is a plain img with the source and the dimensions of its file, which decodes off the main thread, and has no loading attribute and no style', () => {
    const { container } = render(
      <Picture
        image={SMALL_CAPTURES[StudySlug.Ravel]}
        alt="A player"
        className="size-14"
      />,
    );
    const image = container.querySelector('img');
    expect(container.firstElementChild).toBe(image);
    expect(
      Object.fromEntries(
        Array.from(image?.attributes ?? [], ({ name, value }) => [name, value]),
      ),
    ).toEqual({
      src: SMALL_CAPTURES[StudySlug.Ravel].src,
      width: '216',
      height: '216',
      alt: 'A player',
      decoding: 'async',
      class: 'size-14',
    });
  });

  it('with isMain it loads before the other pictures, and nothing else changes (index-pages R-03)', () => {
    const attributesOf = (
      isMain: boolean,
    ): ReadonlyArray<ReadonlyArray<string>> =>
      Array.from(
        render(
          <Picture
            image={CAPTURES[StudySlug.Ravel]}
            alt="A player"
            className="w-full"
            isMain={isMain}
          />,
        ).container.querySelector('img')?.attributes ?? [],
        ({ name, value }) => [name, value],
      );
    const usual = attributesOf(false);
    expect(
      attributesOf(true).filter(
        ([name]) => !usual.some(([other]) => other === name),
      ),
    ).toEqual([['fetchpriority', 'high']]);
    expect(attributesOf(true)).toEqual(expect.arrayContaining([...usual]));
  });

  it('with isMain it is in a picture element with no box, so that a prefetch of its page does not download it: React writes no preload for such an img', () => {
    const { container } = render(
      <Picture
        image={CAPTURES[StudySlug.Ravel]}
        alt="A player"
        className="w-full"
        isMain
      />,
    );
    const frame = container.firstElementChild;
    expect(frame?.tagName).toBe('PICTURE');
    expect(classesOf(frame)).toEqual(['contents']);
    expect(Array.from(frame?.children ?? [], (part) => part.tagName)).toEqual([
      'IMG',
    ]);
  });
});
