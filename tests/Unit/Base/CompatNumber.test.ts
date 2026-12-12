import { describe, expect, it } from 'vitest';
import { onlyNumber, pos, posLast, strToFloat, strToFloatDef, strToInt, toText, trim } from '../../../src/Protocol/Base/CompatNumber.js';

describe('CompatNumber', () => {
  it.each([
    ['1,5', 1.5],
    ['  1,5  ', 1.5],
    ['+1,25', 1.25],
    ['-1,25', -1.25],
    ['1E3', 1000],
    ['1,5e-1', 0.15],
    [',5', 0.5],
    ['5,', 5],
    ['01,50', 1.5],
  ])('strToFloat(%j) = %d', (text, value) => {
    expect(strToFloat(text)).toBe(value);
  });

  it.each(['1.5', '', '   ', '-', '+', '1,2,3', '1 ,5', 'ABC', '1E', ',', '1E999', '\t1,5'])('strToFloat(%j) fails', (text) => {
    expect(strToFloat(text)).toBeNull();
  });

  it('dot separator only when asked, and then the comma fails', () => {
    expect(strToFloat('1.5', '.')).toBe(1.5);
    expect(strToFloat('1,5', '.')).toBeNull();
  });

  it('strToFloatDef falls back', () => {
    expect(strToFloatDef('x', 7)).toBe(7);
    expect(strToFloatDef('2,5', 7)).toBe(2.5);
  });

  it.each([
    ['01500', 1500],
    ['  42', 42],
    ['+7', 7],
    ['-7', -7],
    ['$FF', 255],
    ['$ff', 255],
    ['-$10', -16],
    ['$FFFFFFFF', -1],
    ['2147483647', 2147483647],
    ['-2147483648', -2147483648],
  ])('strToInt(%j) = %d', (text, value) => {
    expect(strToInt(text)).toBe(value);
  });

  it.each(['', ' ', '-', '+', '42 ', '1,5', '1.5', '$', '$G', '2147483648', '$100000000', 'IIIII', '1E3'])('strToInt(%j) fails', (text) => {
    expect(strToInt(text)).toBeNull();
  });

  it('trim removes every control char and space from the ends only', () => {
    expect(trim('\x02 01 500\r\n\x03')).toBe('01 500');
    expect(trim('\x00\x01\x1f')).toBe('');
  });

  it('pos and posLast are 1-based, 0 when absent', () => {
    expect(pos('\x02', 'a\x02b\x02')).toBe(2);
    expect(posLast('\x02', 'a\x02b\x02')).toBe(4);
    expect(pos('x', 'abc')).toBe(0);
    expect(posLast('x', 'abc')).toBe(0);
  });

  it('onlyNumber keeps digits', () => {
    expect(onlyNumber('+001.250\x03')).toBe('001250');
  });

  it('toText keeps one char per byte', () => {
    expect(toText(Uint8Array.from([0x02, 0x41, 0xe9, 0x03]))).toBe('\x02A\xe9\x03');
  });
});
