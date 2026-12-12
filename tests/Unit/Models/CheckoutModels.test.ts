import { describe, expect, it } from 'vitest';
import { createProtocol } from '../../../src/Protocol/Base/ProtocolFactory.js';
import { toReading } from '../../../src/Protocol/Base/ReadingFactory.js';
import type { ScaleModel } from '../../../src/Protocol/ScaleModel.js';
import { bytesToHex, hexToBytes } from '../../Support/compatCase.js';


// estes casos documentam a leitura da origem
const COMPAT = { profile: 'compat' } as const;
const frameOf = (model: ScaleModel, hex: string) => {
  const split = createProtocol(model).frame(hexToBytes(hex));
  return split === null ? null : { frame: bytesToHex(split.frame), rest: bytesToHex(split.rest) };
};

const read = (model: ScaleModel, hex: string) => {
  const bytes = hexToBytes(hex);
  return toReading(createProtocol(model, COMPAT).interpret(bytes), bytes, true);
};

const STX_ETX = '02 30 31 32 35 30 03';
const STX_CR = '02 30 31 2E 32 35 30 0D';
const MAGELLAN_A = '02 20 30 30 31 32 35 30 28 30 30 30 36 32 35 30 30 30 35 30 30 0D 00';
const PLUS_ETX = '02 2B 30 31 2E 32 35 30 03';

// [model, a whole frame, whether two stuck frames give the last one]
const CASES: [ScaleModel, string, boolean][] = [
  ['filizola', STX_ETX, false],
  ['filizola', STX_CR, false],
  ['digitron', STX_ETX, false],
  ['magellan', MAGELLAN_A, false],
  ['magellan', STX_ETX, false],
  ['magellan', '02 53 53 53 53 53 0D', false],
  ['ramuza', '02 2B 30 30 31 2C 32 35 30 03', true],
  ['ramuza', '02 20 31 2E 32 35 30 6B 67 0D', true],
  ['muller', PLUS_ETX, false],
  ['rinnert', PLUS_ETX, false],
];

describe.each(CASES)('%s frame() of %s', (model, whole, keepsLast) => {
  it('whole frame', () => expect(frameOf(model, whole)).toEqual({ frame: whole, rest: '' }));

  it('half a frame waits for more', () => {
    expect(frameOf(model, whole.slice(0, -3))).toBeNull();
    expect(frameOf(model, '')).toBeNull();
  });

  it('two stuck frames', () => {
    expect(frameOf(model, `${whole} ${whole}`)).toEqual(keepsLast ? { frame: whole, rest: '' } : { frame: whole, rest: whole });
  });

  it('drops the garbage before the STX', () => {
    expect(frameOf(model, `30 30 ${whole}`)).toEqual({ frame: whole, rest: '' });
  });
});

describe('checkout models interpret()', () => {
  it('Digitron UL frame is whatever arrived (no terminator to wait for)', () => {
    expect(frameOf('digitron-ul', '45 31 32 33 34 2E 35')).toEqual({ frame: '45 31 32 33 34 2E 35', rest: '' });
  });

  it('Digitron empty answer is invalid, never 0', () => {
    expect(read('digitron', '')).toMatchObject({ status: 'invalid', compatCode: -9 });
  });

  it('Digitron UL turns the count into a weight with 2 decimals', () => {
    expect(read('digitron-ul', '44 30 30 30 30 35')).toMatchObject({ status: 'ok', kg: 0.05, kgText: '0.05' });
  });

  it('Magellan sticky decimals live in the instance', () => {
    const magellan = createProtocol('magellan', COMPAT);
    magellan.interpret(hexToBytes(MAGELLAN_A));
    expect(magellan.interpret(hexToBytes(STX_ETX)).code).toBe(12.5);
    expect(createProtocol('magellan', COMPAT).interpret(hexToBytes(STX_ETX)).code).toBe(1.25);
  });

  it('Filizola long field reads the first 6 chars as grams', () => {
    expect(read('filizola', '02 30 30 31 32 35 30 20 30 20 30 20 30 03')).toMatchObject({ kg: 1.25, kgText: '1.250' });
  });

  it('Filizola long field converts the head with the machine separator', () => {
    const frame = hexToBytes('02 30 31 2E 32 35 30 20 30 20 30 20 30 03');
    expect(createProtocol('filizola', COMPAT).interpret(frame).code).toBe(0);
    expect(createProtocol('filizola', { ...COMPAT, compatDecimalSeparator: '.' }).interpret(frame).code).toBe(0.00125);
  });

  it('Muller keeps the text as it came, Rinnert reads the dot', () => {
    const hex = '02 2B 30 30 31 2E 32 35 30 03';
    expect(read('muller', hex)).toMatchObject({ kg: 1250, kgText: '1250' });
    expect(read('rinnert', hex)).toMatchObject({ kg: 1.25, kgText: '001.250' });
  });

  it('Ramuza sends the price per kg like the Toledo', () => {
    expect(bytesToHex(createProtocol('ramuza').pricePerKgRequest(12.99))).toBe('02 30 30 31 32 39 39 03');
  });
});
