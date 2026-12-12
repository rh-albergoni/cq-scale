import { describe, expect, it } from 'vitest';
import { copy, decimalText, padLeft } from '../../../src/Protocol/Base/CompatNumber.js';

describe('copy (1-based)', () => {
  it.each([
    ['abcdef', 2, 3, 'bcd'],
    ['abcdef', 1, 6, 'abcdef'],
    ['abcdef', 0, 3, 'abc'],
    ['abcdef', -5, 2, 'ab'],
    ['abcdef', 5, 10, 'ef'],
    ['abcdef', 7, 1, ''],
    ['abcdef', 99, 1, ''],
    ['abcdef', 2, 0, ''],
    ['abcdef', 2, -1, ''],
    ['', 1, 1, ''],
  ])('copy(%j, %d, %d) = %j', (s, index, count, expected) => {
    expect(copy(s, index, count)).toBe(expected);
  });
});

describe('padLeft', () => {
  it('fills on the left', () => {
    expect(padLeft('1299', 6, '0')).toBe('001299');
  });

  it('a longer text keeps its first chars (cut on the right side)', () => {
    expect(padLeft('1234567', 6, '0')).toBe('123456');
  });

  it('same length stays', () => {
    expect(padLeft('123456', 6, '0')).toBe('123456');
  });
});

describe('decimalText', () => {
  it.each([
    [1500, 3, '1.500'],
    [5, 3, '0.005'],
    [0, 3, '0.000'],
    [-1250, 3, '-1.250'],
    [125, 2, '1.25'],
    [42, 0, '42'],
  ])('decimalText(%d, %d) = %j', (value, decimals, expected) => {
    expect(decimalText(value, decimals)).toBe(expected);
  });
});
