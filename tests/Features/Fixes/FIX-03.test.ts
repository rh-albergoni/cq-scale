import { describe, expect, it } from 'vitest';
import { MemoryTransport } from '../../../src/Adapters/Memory/MemoryTransport.js';
import { ScaleLib } from '../../../src/Facade/ScaleLib.js';
import { createProtocol } from '../../../src/Protocol/Base/ProtocolFactory.js';
import { toReading } from '../../../src/Protocol/Base/ReadingFactory.js';
import { goldenCodes, hexToBytes, readCase } from '../../Support/compatCase.js';

describe('FIX-03: the sign is kept', () => {
  it.each([
    ['05-toledo-selfcheckout', 1, -0.25],
    ['25-ramuza', 6, -1.25],
    ['29-muller', 4, -1.25],
    ['30-rinnert', 5, -1.25],
    ['32-libratek-wt3000ir', 3, -0.298],
    ['33-wt3000ir-abs', 5, -1.25],
    ['34-wt3000-abs', 3, -0.876],
    ['52-trentin', 3, -1.25],
  ] as const)('golden %s #%i: the golden value in compat, negative in recommended', (name, index, kg) => {
    expect(readCase(name, 'compat')[index]!.compatCode).toBe(goldenCodes(name)[index]);
    expect(readCase(name, 'recommended')[index]).toMatchObject({ status: 'negative', kg });
  });

  it('the other answers of golden 05 and 25 read the same in both profiles', () => {
    for (const [name, signed] of [['05-toledo-selfcheckout', 1], ['25-ramuza', 6]] as const) {
      const compat = readCase(name, 'compat').map((r) => r.compatCode);
      const recommended = readCase(name, 'recommended').map((r) => r.compatCode);
      expect(recommended.filter((_, i) => i !== signed)).toEqual(compat.filter((_, i) => i !== signed));
    }
  });

  it('-1 kg is a negative weight, not the unstable state', () => {
    const frame = hexToBytes('02 2D 30 30 31 2C 30 30 30 03');
    const protocol = createProtocol('toledo');
    expect(toReading(protocol.interpret(frame), frame, true, 0, { fixes: protocol.fixes })).toMatchObject({ status: 'negative', kg: -1, kgText: '-001.000' });
    expect(toReading(createProtocol('toledo', { profile: 'compat' }).interpret(frame), frame, true)).toMatchObject({ status: 'ok', kg: 1 });
  });

  it('the session reads the sign and the app can turn the fix off', async () => {
    const frame = hexToBytes('02 2D 30 30 30 2C 32 35 30 03');
    const read = (fixes?: { 'FIX-03': boolean }) => ScaleLib.make({ model: 'toledo', transport: new MemoryTransport([frame]), fixes }).read();
    expect(await read()).toMatchObject({ status: 'negative', kg: -0.25 });
    expect(await read({ 'FIX-03': false })).toMatchObject({ status: 'ok', kg: 0.25 });
  });
});
