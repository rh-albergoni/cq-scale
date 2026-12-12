import { describe, expect, it } from 'vitest';
import { fixedLength, lastComplete, stxEtx, untilCr, type FrameReader } from '../../../src/Protocol/Base/FrameReaders.js';
import { bytesToHex, hexToBytes } from '../../Support/compatCase.js';

const run = (reader: FrameReader, hex: string) => {
  const split = reader(hexToBytes(hex));
  return split === null ? null : { frame: bytesToHex(split.frame), rest: bytesToHex(split.rest) };
};

/** Feeds one byte at a time and returns how many bytes it took to get a frame. */
const bytesUntilFrame = (reader: FrameReader, hex: string) => {
  const bytes = hexToBytes(hex);
  for (let n = 1; n <= bytes.length; n++) if (reader(bytes.subarray(0, n)) !== null) return n;
  return null;
};

describe('stxEtx', () => {
  it('whole frame', () => expect(run(stxEtx, '02 30 31 03')).toEqual({ frame: '02 30 31 03', rest: '' }));
  it('waits for the ETX one byte at a time', () => expect(bytesUntilFrame(stxEtx, '02 30 31 03')).toBe(4));
  it('two stuck frames: the first and the rest', () => {
    expect(run(stxEtx, '02 30 03 02 31 03')).toEqual({ frame: '02 30 03', rest: '02 31 03' });
  });
  it('drops garbage before the STX', () => expect(run(stxEtx, '30 03 02 31 03')).toEqual({ frame: '02 31 03', rest: '' }));
  it('without STX or ETX it waits', () => {
    expect(run(stxEtx, '30 31 03')).toBeNull();
    expect(run(stxEtx, '02 30 31')).toBeNull();
  });
});

describe('untilCr', () => {
  it('whole line', () => expect(run(untilCr, '30 31 0D')).toEqual({ frame: '30 31 0D', rest: '' }));
  it('waits for the CR one byte at a time', () => expect(bytesUntilFrame(untilCr, '30 31 0D')).toBe(3));
  it('two stuck lines: the first and the rest', () => {
    expect(run(untilCr, '30 0D 31 0D')).toEqual({ frame: '30 0D', rest: '31 0D' });
  });
  it('garbage before is a line of its own', () => {
    expect(run(untilCr, '58 0D 30 31 0D')).toEqual({ frame: '58 0D', rest: '30 31 0D' });
  });
});

describe('fixedLength', () => {
  const four = fixedLength(4);
  it('whole frame', () => expect(run(four, '02 30 31 32')).toEqual({ frame: '02 30 31 32', rest: '' }));
  it('waits for the length one byte at a time', () => expect(bytesUntilFrame(four, '02 30 31 32')).toBe(4));
  it('two stuck frames: the first and the rest', () => {
    expect(run(four, '02 30 31 32 02 33')).toEqual({ frame: '02 30 31 32', rest: '02 33' });
  });
  it('drops garbage before the STX', () => expect(run(four, '31 32 02 30 31 32')).toEqual({ frame: '02 30 31 32', rest: '' }));
  it('refuses a length that would never consume bytes', () => expect(() => fixedLength(0)).toThrow(RangeError));
});

describe('lastComplete', () => {
  const last = lastComplete(stxEtx);
  it('whole frame', () => expect(run(last, '02 30 03')).toEqual({ frame: '02 30 03', rest: '' }));
  it('waits one byte at a time', () => expect(bytesUntilFrame(last, '02 30 03')).toBe(3));
  it('two stuck frames: the last one', () => {
    expect(run(last, '02 30 03 02 31 03')).toEqual({ frame: '02 31 03', rest: '' });
  });
  it('keeps the unfinished tail as rest', () => {
    expect(run(last, '02 30 03 02 31 03 02 32')).toEqual({ frame: '02 31 03', rest: '02 32' });
  });
  it('garbage before', () => expect(run(last, '31 03 02 30 03')).toEqual({ frame: '02 30 03', rest: '' }));
  it('nothing complete', () => expect(run(last, '02 30')).toBeNull());
});
