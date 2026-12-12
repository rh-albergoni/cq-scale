import { describe, expect, it } from 'vitest';
import { createProtocol } from '../../../src/Protocol/Base/ProtocolFactory.js';
import { bytesToHex, hexToBytes } from '../../Support/compatCase.js';

const toledo = () => createProtocol('toledo', { profile: 'compat' });

const frameOf = (hex: string) => {
  const split = toledo().frame(hexToBytes(hex));
  return split === null ? null : { frame: bytesToHex(split.frame), rest: bytesToHex(split.rest) };
};

const B = '02 30 31 35 30 30 03';
const A = '02 20 30 30 31 35 30 30 20 30 30 30 30 30 30 30 30 30 30 30 30 0D 4B';
const A_TWO_DECIMALS = '02 20 30 30 31 35 30 30 28 30 30 30 30 30 30 30 30 30 30 30 30 0D 4B';
const P03 = '02 62 20 20 30 30 31 35 30 30 30 30 30 30 30 30 0D';
const ETH = `02 30 32 20 20 20 30 30 31 35 30 30 ${'30 '.repeat(47)}10 03 00`;

describe('Toledo frame()', () => {
  it.each([
    ['B', B],
    ['A with its checksum', A],
    ['P03', P03],
    ['Ethernet with its checksum', ETH],
    ['C', '02 20 31 2E 35 30 30 6B 67 0D'],
  ])('whole frame: %s', (_, hex) => {
    expect(frameOf(hex)).toEqual({ frame: hex, rest: '' });
  });

  it('half a frame waits for more', () => {
    expect(frameOf('02 30 31 35')).toBeNull();
    // A without the checksum byte yet
    expect(frameOf(A.slice(0, -3))).toBeNull();
  });

  it('two stuck frames: the last one and the rest', () => {
    expect(frameOf(`02 30 31 30 30 30 03 ${B}`)).toEqual({ frame: B, rest: '' });
    expect(frameOf(`02 30 31 30 30 30 03 ${B} 02 30`)).toEqual({ frame: B, rest: '02 30' });
  });

  it('garbage before the STX is dropped', () => {
    expect(frameOf(`30 30 03 ${B}`)).toEqual({ frame: B, rest: '' });
  });

  it('nothing arrived', () => expect(frameOf('')).toBeNull());
});

describe('Toledo interpret()', () => {
  it('keeps the two decimals of an A frame for the next B frame of the same instance', () => {
    const protocol = toledo();
    protocol.interpret(hexToBytes(A_TWO_DECIMALS));
    expect(protocol.interpret(hexToBytes(B)).code).toBe(15);
    expect(toledo().interpret(hexToBytes(B)).code).toBe(1.5);
  });

  it('text of an integer weight keeps the implied decimals', () => {
    expect(toledo().interpret(hexToBytes(B))).toEqual({ code: 1.5, kgText: '1.500' });
  });
});

describe('Toledo commands', () => {
  it.each([
    ['tare', () => toledo().tareRequest(), '54'],
    ['zero', () => toledo().zeroRequest(), '5A'],
    ['display', () => toledo().displayRequest(), '4C'],
  ])('%s', (_, request, hex) => {
    expect(bytesToHex(request())).toBe(hex);
  });

  it('price per kg in cents, 6 digits', () => {
    expect(bytesToHex(toledo().pricePerKgRequest(12.99))).toBe('02 30 30 31 32 39 39 03');
    expect(bytesToHex(toledo().pricePerKgRequest(0))).toBe('02 30 30 30 30 30 30 03');
  });

  it('refuses a price that is not a number from zero up', () => {
    for (const price of [-1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => toledo().pricePerKgRequest(price)).toThrow(expect.objectContaining({ code: 'INVALID_CONFIG' }));
    }
  });

  it('a model without the commands says it does not support them', () => {
    expect(() => createProtocol('generic').tareRequest()).toThrow(expect.objectContaining({ code: 'NOT_SUPPORTED' }));
  });
});
