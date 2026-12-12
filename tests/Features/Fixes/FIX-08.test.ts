import { describe, expect, it } from 'vitest';
import { MemoryTransport } from '../../../src/Adapters/Memory/MemoryTransport.js';
import { ScaleLib } from '../../../src/Facade/ScaleLib.js';
import { goldenCodes, loadCompatCase, readCase } from '../../Support/compatCase.js';

describe('FIX-08: WT1000 and WT3000 ABS read a single frame, WT3000 ABS `US` is unstable', () => {
  it.each([
    ['34-wt3000-abs', 1, { status: 'ok', kg: 0.876 }],
    ['34-wt3000-abs', 2, { status: 'unstable', kg: null }],
    ['35-wt1000', 1, { status: 'ok', kg: 1.25 }],
  ] as const)('golden %s #%i: the golden value in compat, %o in recommended', (name, index, reading) => {
    expect(readCase(name, 'compat')[index]!.compatCode).toBe(goldenCodes(name)[index]);
    expect(readCase(name, 'recommended')[index]).toMatchObject(reading);
  });

  it('two frames read the same in both profiles', () => {
    expect(readCase('34-wt3000-abs', 'recommended')[0]!.compatCode).toBe(0.876);
    expect(readCase('35-wt1000', 'recommended').map((r) => r.compatCode)).toEqual([1.25, 1.25, -1, -1.25]);
  });

  it('the session reads a single frame without waiting for a second one', async () => {
    const single = loadCompatCase('35-wt1000').responses[1]!;
    const read = (profile: 'compat' | 'recommended') =>
      ScaleLib.make({ model: 'weightech-wt1000', transport: new MemoryTransport([single]), profile, timeouts: { readMs: 150 } }).read();
    expect(await read('recommended')).toMatchObject({ status: 'ok', kg: 1.25 });
    expect(await read('compat')).toMatchObject({ compatCode: 0 });
  });
});
