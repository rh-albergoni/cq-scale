import { describe, expect, it } from 'vitest';
import { createProtocol } from '../../../src/Protocol/Base/ProtocolFactory.js';
import { toReading } from '../../../src/Protocol/Base/ReadingFactory.js';
import type { ScaleProfile } from '../../../src/Protocol/Base/ScaleProtocolBase.js';
import { goldenCodes, readCase } from '../../Support/compatCase.js';

const bytes = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0));

describe('FIX-06: states the original read as a weight', () => {
  it.each([
    ['14-toledo2090', 4, 'unstable'],
    ['45-precision', 4, 'unstable'],
    ['51-saturno', 3, 'unstable'],
    ['42-magna', 3, 'unstable'],
    ['23-digitron-ul', 2, 'invalid'],
  ] as const)('golden %s #%i: the golden value in compat, %s in recommended', (name, index, status) => {
    expect(readCase(name, 'compat')[index]!.compatCode).toBe(goldenCodes(name)[index]);
    expect(readCase(name, 'recommended')[index]).toMatchObject({ status, kg: null });
  });

  it('the other answers of those cases read the same in both profiles', () => {
    for (const [name, changed] of [['14-toledo2090', 4], ['42-magna', 3], ['23-digitron-ul', 2]] as const) {
      const compat = readCase(name, 'compat').map((r) => r.compatCode);
      const recommended = readCase(name, 'recommended').map((r) => r.compatCode);
      expect(recommended.filter((_, i) => i !== changed)).toEqual(compat.filter((_, i) => i !== changed));
    }
  });

  it('Precision with a STX reads the negative status after it', () => {
    // `STX H001250 CR`: the format of modelos/continuas.md with the STX the golden 45 puts in front
    const frame = bytes('\x02H001250\r');
    expect(createProtocol('precision', { profile: 'compat' }).interpret(frame).code).toBe(1.25);
    expect(createProtocol('precision').interpret(frame).code).toBe(-2);
  });

  it('WT27R with tare: the gross in compat, the net in recommended', () => {
    // `EB,kg,B:±NNNNNN,T:NNNNNN,L:±NNNNNN` from modelos/weightech.md, unit `g ` so the field is grams
    const frame = bytes('EB,g ,B: 001500,T:000300,L: 001200\r\n');
    const read = (profile: ScaleProfile) => toReading(createProtocol('weightech-wt27r-eth', { profile }).interpret(frame), frame, true);
    expect(read('compat')).toMatchObject({ status: 'ok', kg: 1.5 });
    expect(read('recommended')).toMatchObject({ status: 'ok', kg: 1.2 });
  });

  it('golden 36 (gross = net) reads the same in both profiles', () => {
    expect(readCase('36-wt27r-eth', 'recommended').map((r) => r.compatCode)).toEqual(goldenCodes('36-wt27r-eth'));
  });

  it('turning FIX-06 off brings the weight back', () => {
    const frame = bytes('001,250O\r\n');
    expect(createProtocol('saturno', { fixes: { 'FIX-06': false } }).interpret(frame).code).toBe(1.25);
  });
});
