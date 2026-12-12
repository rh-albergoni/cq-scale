import { describe, expect, it } from 'vitest';
import { createProtocol } from '../../../src/Protocol/Base/ProtocolFactory.js';
import { goldenCodes, hexToBytes, readCase } from '../../Support/compatCase.js';

describe('FIX-07: Muller keeps the dot, Libratek takes spaces after the sign', () => {
  it.each([
    ['29-muller', 1, 1.25],
    ['55-libratek-posicao', 1, 0.298],
  ] as const)('golden %s #%i: the golden value in compat, the weight in recommended', (name, index, kg) => {
    expect(readCase(name, 'compat')[index]!.compatCode).toBe(goldenCodes(name)[index]);
    expect(readCase(name, 'recommended')[index]).toMatchObject({ status: 'ok', kg });
  });

  it('the other answers of golden 29 and 55 keep their golden value (the Muller negative is FIX-03)', () => {
    expect(readCase('29-muller', 'recommended').map((r) => r.compatCode).slice(0, 4)).toEqual([1.25, 1.25, 0, -1]);
    expect(readCase('55-libratek-posicao', 'recommended').map((r) => r.compatCode)).toEqual([0.298, 0.298, -1, -2]);
  });

  it('a negative Libratek weight keeps its sign next to the digits', () => {
    // `ST,GS,-   0.298  kg` CRLF: the format of modelos/libratek.md with a `-`
    const frame = hexToBytes('53 54 2C 47 53 2C 2D 20 20 20 30 2E 32 39 38 20 20 6B 67 0D 0A');
    const position = { start: 7, length: 9 };
    expect(createProtocol('libratek', { position, profile: 'compat' }).interpret(frame).code).toBe(0);
    expect(createProtocol('libratek', { position }).interpret(frame)).toEqual({ code: -0.298, kgText: '-0.298' });
  });
});
