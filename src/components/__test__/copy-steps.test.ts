import { describe, expect, it, vi } from 'vitest';
import { CONTACT_ADDRESS } from '../../site';
import {
  copyText,
  CopyStatus,
  type CopyView,
  expired,
  FIRST_VIEW,
  settled,
  started,
} from '../copy-steps';

const REFUSED = new Error('Write permission denied.');
const resolving = () => Promise.resolve();
const refusing = () => Promise.reject(REFUSED);

describe('the steps of a copy (home-sections R-08, R-09)', () => {
  it('starts with no attempt, the label Copy address and an empty status', () => {
    expect(FIRST_VIEW).toEqual({
      attempt: 0,
      copied: false,
      status: CopyStatus.None,
    });
  });

  const copiedView: CopyView = {
    attempt: 1,
    copied: true,
    status: CopyStatus.Copied,
  };

  it('a start empties the status and keeps the label', () => {
    expect(started(2)(copiedView)).toEqual({
      attempt: 2,
      copied: true,
      status: CopyStatus.None,
    });
  });

  it('a result applies only to the latest attempt', () => {
    expect(settled(2, CopyStatus.Refused)(started(2)(copiedView))).toEqual({
      attempt: 2,
      copied: false,
      status: CopyStatus.Refused,
    });
    expect(settled(1, CopyStatus.Refused)(started(2)(copiedView))).toEqual(
      started(2)(copiedView),
    );
  });

  it('the end of the 2 seconds clears the label and the status', () => {
    expect(expired(copiedView)).toEqual({
      attempt: 1,
      copied: false,
      status: CopyStatus.None,
    });
  });

  it('copyText refuses with no clipboard, and turns a write into Copied or Refused', async () => {
    expect(await copyText(undefined, CONTACT_ADDRESS)).toBe(CopyStatus.Refused);
    const clipboard = { writeText: vi.fn(resolving) } as unknown as Clipboard;
    expect(await copyText(clipboard, CONTACT_ADDRESS)).toBe(CopyStatus.Copied);
    const refused = { writeText: vi.fn(refusing) } as unknown as Clipboard;
    expect(await copyText(refused, CONTACT_ADDRESS)).toBe(CopyStatus.Refused);
  });
});
