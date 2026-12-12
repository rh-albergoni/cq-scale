import { describe, expect, it } from 'vitest';
import { createProtocol } from '../../../src/Protocol/Base/ProtocolFactory.js';
import { hexToBytes, loadCompatCase, readCase } from '../../Support/compatCase.js';

describe('FIX-09: a number takes `.` and `,` in any region', () => {
  it.each([
    ['44-lenke', 4, 1.25],
    ['51-saturno', 2, 1.25],
    ['41-siciliano', 4, 5],
  ] as const)('golden %s #%i: the golden value in compat, the weight in recommended', (name, index, kg) => {
    const expected = loadCompatCase(name).expected.responses[index]!;
    const compat = readCase(name, 'compat')[index]!;
    if (expected.error === undefined) expect(compat.compatCode).toBe(expected.weight);
    else expect(compat.compatError).toBe(expected.error);

    expect(readCase(name, 'recommended')[index]).toMatchObject({ status: 'ok', kg });
  });

  it('Magellan reads a comma on an English machine (only the dot was swapped)', () => {
    const frame = hexToBytes('02 31 2C 32 35 30 03');
    expect(createProtocol('magellan', { profile: 'compat', compatDecimalSeparator: '.' }).interpret(frame).code).toBe(0);
    expect(createProtocol('magellan', { compatDecimalSeparator: '.' }).interpret(frame)).toEqual({ code: 1.25, kgText: '1.250' });
  });

  it('the kg text always comes with a dot', () => {
    expect(readCase('51-saturno', 'recommended')[0]!.kgText).toBe('001.250');
    expect(readCase('44-lenke', 'recommended')[4]!.kgText).toBe('0001.25');
  });
});
