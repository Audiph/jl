import { ICO_ENTRY_BYTES, ICO_HEADER_BYTES } from '../../make-meta-images.ts';

const ICO_COUNT_AT = 4;
const ENTRY_LENGTH_AT = 8;
const ENTRY_OFFSET_AT = 12;

export const RGBA_CHANNELS = 4;

export interface IcoEntry {
  readonly size: number;
  readonly bytes: number;
  readonly offset: number;
}

export const icoEntries = (ico: Uint8Array): ReadonlyArray<IcoEntry> => {
  const view = Buffer.from(ico);
  return Array.from(
    { length: view.readUInt16LE(ICO_COUNT_AT) },
    (_entry, index) => {
      const start = ICO_HEADER_BYTES + ICO_ENTRY_BYTES * index;
      return {
        size: view.readUInt8(start),
        bytes: view.readUInt32LE(start + ENTRY_LENGTH_AT),
        offset: view.readUInt32LE(start + ENTRY_OFFSET_AT),
      };
    },
  );
};

export const imagesOfIco = (ico: Uint8Array): ReadonlyArray<Uint8Array> =>
  icoEntries(ico).map((entry) =>
    ico.subarray(entry.offset, entry.offset + entry.bytes),
  );
