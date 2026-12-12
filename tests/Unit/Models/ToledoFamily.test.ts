import { describe, expect, it } from 'vitest';
import { createProtocol } from '../../../src/Protocol/Base/ProtocolFactory.js';
import { toReading } from '../../../src/Protocol/Base/ReadingFactory.js';
import { ScaleModels, type ScaleModel } from '../../../src/Protocol/ScaleModel.js';
import { bytesToHex, hexToBytes } from '../../Support/compatCase.js';

const frameOf = (model: ScaleModel, hex: string) => {
  const split = createProtocol(model).frame(hexToBytes(hex));
  return split === null ? null : { frame: bytesToHex(split.frame), rest: bytesToHex(split.rest) };
};

const TOLEDO_2090 = '0D 02 20 20 20 30 30 30 31 35 30 30 30 30 30 30 30 0D';
const TOLEDO_2090N = '02 20 20 20 30 30 31 35 30 30 30 30 30 30 30 30 0D';
const TOLEDO_2180 = '60 30 31 2E 35 30 30 0D';
const TOLEDO_9091 = '02 22 20 20 30 30 31 35 30 30 30 30 30 30 30 30 0D 00';
const TOLEDO_BCS21 = '02 53 2B 30 30 31 2E 35 30 30 0D';

// [model, a whole frame, garbage the reader drops before it]
const CASES: [ScaleModel, string, string][] = [
  ['toledo-2090', TOLEDO_2090, ''],
  ['toledo-2090n', TOLEDO_2090N, '30 30 '],
  ['toledo-2180', TOLEDO_2180, ''],
  ['toledo-ti420', TOLEDO_2180, ''],
  ['toledo-9091', TOLEDO_9091, '30 30 '],
  ['toledo-bcs21', TOLEDO_BCS21, '30 30 '],
];

describe.each(CASES)('%s frame()', (model, whole, garbage) => {
  it('whole frame', () => expect(frameOf(model, whole)).toEqual({ frame: whole, rest: '' }));

  it('half a frame waits for more', () => {
    expect(frameOf(model, whole.slice(0, -3))).toBeNull();
    expect(frameOf(model, '')).toBeNull();
  });

  it('two stuck frames', () => {
    const split = frameOf(model, `${whole} ${whole}`);
    // BCS21 keeps the last frame, the others give the first and leave the second
    expect(split).toEqual(model === 'toledo-bcs21' ? { frame: whole, rest: '' } : { frame: whole, rest: whole });
  });

  it.runIf(garbage !== '')('drops the garbage before the STX', () => {
    expect(frameOf(model, `${garbage}${whole}`)).toEqual({ frame: whole, rest: '' });
  });
});

describe('Toledo family interpret()', () => {
  const read = (model: ScaleModel, hex: string) => {
    const bytes = hexToBytes(hex);
    return toReading(createProtocol(model, { profile: 'compat' }).interpret(bytes), bytes, true);
  };

  it('2090 flag r is a real negative weight, not a state', () => {
    const reading = read('toledo-2090', '0D 02 20 72 20 30 30 30 31 35 30 30 30 30 30 30 30');
    expect(reading).toMatchObject({ status: 'negative', kg: -1.5, kgText: '-1.500' });
  });

  it('2090 flag r on a field that already has a minus gives a clean positive text', () => {
    const reading = read('toledo-2090', '0D 02 20 72 20 2D 30 30 31 35 30 30 30 30 30 30 30');
    expect(reading).toMatchObject({ status: 'ok', kg: 1.5, kgText: '1.500' });
  });

  it('2090 with one line is invalid with the compat error, never throws', () => {
    expect(read('toledo-2090', '02 20 20 20 30 30 30 31 35 30 30')).toMatchObject({ status: 'invalid', compatError: 'EStringListError' });
  });

  it('2090 and 9091 give -9 when nothing came', () => {
    expect(createProtocol('toledo-2090').interpret(new Uint8Array(0)).code).toBe(-9);
    expect(createProtocol('toledo-9091').interpret(new Uint8Array(0)).code).toBe(-9);
  });

  it('2180 reads its own frame with the CR', () => {
    expect(createProtocol('toledo-2180').interpret(hexToBytes(TOLEDO_2180))).toEqual({ code: 1.5, kgText: '01.500' });
  });

  it('only the 2090 asks without clearing the port first', () => {
    expect(ScaleModels['toledo-2090'].purge).toBe(false);
    expect(ScaleModels['toledo-2090n'].purge).toBe(true);
  });
});
