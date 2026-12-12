import { describe, expect, it } from 'vitest';
import { createProtocol } from '../../../src/Protocol/Base/ProtocolFactory.js';
import { toReading } from '../../../src/Protocol/Base/ReadingFactory.js';
import type { ScaleModel } from '../../../src/Protocol/ScaleModel.js';
import { goldenCodes, hexToBytes, readCase } from '../../Support/compatCase.js';

const compatCodes = (name: string) => readCase(name, 'compat').map((r) => r.compatCode);
/** Recommended readings as a code, or `'invalid'`. */
const fixedCodes = (name: string) => readCase(name, 'recommended').map((r) => (r.status === 'invalid' ? 'invalid' : r.compatCode));

/** A frame `STX S1 PPPPPP S2 TTTTTT UUUUUU CR CS` with a right checksum. */
function aFrame(s1: number, weight: string, s2: number): Uint8Array {
  const body = [0x02, s1, ...Array.from(weight, (c) => c.charCodeAt(0)), s2, ...Array(12).fill(0x30), 0x0d];
  const sum = body.reduce((total, byte) => total + byte, 0);
  return Uint8Array.from([...body, -sum & 0xff]);
}

const readAll = (model: ScaleModel, frames: Uint8Array[]) => {
  const protocol = createProtocol(model);
  return frames.map((frame) => toReading(protocol.interpret(frame), frame, true, 0, { fixes: protocol.fixes }));
};

describe('FIX-05: Toledo and Magellan status per frame, with checksum', () => {
  it('golden 08: the decimals stick in compat, a wrong checksum is invalid and nothing sticks in recommended', () => {
    expect(compatCodes('08-toledo-prt-a')).toEqual(goldenCodes('08-toledo-prt-a'));
    expect(fixedCodes('08-toledo-prt-a')).toEqual([1.5, 'invalid', 1.5]);
  });

  it('golden 24: A frames with checksum 00 are invalid and the last B frame is 1,25 again', () => {
    expect(compatCodes('24-magellan')).toEqual(goldenCodes('24-magellan'));
    expect(fixedCodes('24-magellan')).toEqual(['invalid', 1.25, -1, -2, -10, 'invalid', 1.25]);
  });

  it.each(['toledo', 'magellan'] as const)('%s A frame: S2 bit 3 gives 2 decimals for that frame only', (model) => {
    const readings = readAll(model, [aFrame(0x20, '001500', 0x28), aFrame(0x20, '001500', 0x20)]);
    expect(readings.map((r) => r.kg)).toEqual([15, 1.5]);
  });

  it.each(['toledo', 'magellan'] as const)('%s A frame: S1 bit 0 is motion, bit 3 is out of range', (model) => {
    const readings = readAll(model, [aFrame(0x21, '001500', 0x20), aFrame(0x28, '001500', 0x20)]);
    expect(readings.map((r) => r.status)).toEqual(['unstable', 'overload']);
  });

  it('the checksum is checked on its 7 low bits (a 7-bit line carries parity in the 8th)', () => {
    const frame = aFrame(0x20, '001500', 0x20);
    frame[22]! ^= 0x80;
    expect(readAll('toledo', [frame])[0]).toMatchObject({ status: 'ok', kg: 1.5 });
    frame[22]! ^= 0x01;
    expect(readAll('toledo', [frame])[0]!.status).toBe('invalid');
  });

  it('golden 09: P03 bit 3 of SWA is the increment, not the decimals', () => {
    expect(compatCodes('09-toledo-p03')).toEqual(goldenCodes('09-toledo-p03'));
    expect(fixedCodes('09-toledo-p03')).toEqual([1.5, 1.5]);
  });

  it('golden 16: the 2090N keeps the weight of a frame without tare', () => {
    expect(compatCodes('16-toledo2090n')[7]).toBe(goldenCodes('16-toledo2090n')[7]);
    expect(fixedCodes('16-toledo2090n')[7]).toBe(1.5);
  });

  it('2090N reads the state relative to the STX', () => {
    const frame = hexToBytes('41 02 20 78 20 30 30 31 35 30 30 30 30 30 30 30 30 0D');
    expect(createProtocol('toledo-2090n', { profile: 'compat' }).interpret(frame).code).toBe(1.5);
    expect(createProtocol('toledo-2090n').interpret(frame).code).toBe(-1);
  });

  it('golden 19: the 9091 gives kg, with or without the 8530 spacer', () => {
    expect(compatCodes('19-toledo9091')).toEqual(goldenCodes('19-toledo9091'));
    expect(fixedCodes('19-toledo9091')).toEqual([1.5, 'invalid', 1.5, 'invalid', -9]);
  });

  it('half an A frame glued to a whole one is read from the last STX, never by the sticky path', () => {
    const protocol = createProtocol('toledo');
    const whole = aFrame(0x20, '001500', 0x28);
    const glued = Uint8Array.from([...whole.subarray(0, 4), ...whole.subarray(0, 22)]);
    expect(protocol.interpret(glued).code).toBe(-9);
    expect(protocol.interpret(Uint8Array.from([...whole.subarray(0, 4), ...whole])).code).toBe(15);
    expect(protocol.interpret(aFrame(0x20, '001500', 0x20)).code).toBe(1.5);
  });

  it('turning FIX-05 off brings the sticky decimals back', () => {
    const protocol = createProtocol('toledo', { fixes: { 'FIX-05': false } });
    const frames = [aFrame(0x20, '001500', 0x28), aFrame(0x20, '001500', 0x20)];
    expect(frames.map((frame) => protocol.interpret(frame).code)).toEqual([15, 15]);
  });
});
