import { describe, expect, it } from 'vitest';
import { MemoryTransport, type MemoryAnswer } from '../../../src/Adapters/Memory/MemoryTransport.js';
import { ScaleLib } from '../../../src/Facade/ScaleLib.js';
import type { ScaleProfile } from '../../../src/Protocol/Base/ScaleProtocolBase.js';
import type { ScaleModel } from '../../../src/Protocol/ScaleModel.js';
import { goldenCodes, hexToBytes, loadCompatCase } from '../../Support/compatCase.js';

const read = (model: ScaleModel, answer: MemoryAnswer, profile?: ScaleProfile) =>
  ScaleLib.make({ model, transport: new MemoryTransport([answer]), profile, timeouts: { readMs: 150 } }).read();

describe('FIX-01: only a complete frame is read', () => {
  it.each([
    ['11-toledo-lixo', 0, 'not-ready'],
    ['11-toledo-lixo', 1, 'ok'],
    ['46-afts', 5, 'ok'],
  ] as const)('golden %s #%i: garbage is a weight or a state in compat, invalid in recommended', async (name, index, compatStatus) => {
    const c = loadCompatCase(name);
    const answer = c.responses[index]!;

    const compat = await read(c.model, answer, 'compat');
    expect(compat).toMatchObject({ status: compatStatus, compatCode: goldenCodes(name)[index] });

    const recommended = await read(c.model, answer);
    expect(recommended).toMatchObject({ status: 'invalid', alive: true, kg: null });
  });

  it('half a frame that never ends: read from the pieces in compat, invalid in recommended', async () => {
    const half = hexToBytes('02 30 31 35');
    expect(await read('toledo', half, 'compat')).toMatchObject({ status: 'ok', kgText: '0.015' });
    expect(await read('toledo', half)).toMatchObject({ status: 'invalid', alive: true });
  });

  it('a frame split in pieces waits for the end in both profiles', async () => {
    const pieces = [hexToBytes('02 30 31'), hexToBytes('35 30'), hexToBytes('30 03')];
    for (const profile of ['compat', 'recommended'] as const) {
      expect(await read('toledo', pieces, profile)).toMatchObject({ status: 'ok', kg: 1.5 });
    }
  });

  it('two frames stuck together give the last one, garbage before the STX is dropped', async () => {
    for (const profile of ['compat', 'recommended'] as const) {
      expect(await read('toledo', hexToBytes('02 30 31 35 30 30 03 02 30 32 30 30 30 03'), profile)).toMatchObject({ status: 'ok', kg: 2 });
      expect(await read('toledo', hexToBytes('41 42 02 30 31 35 30 30 03'), profile)).toMatchObject({ status: 'ok', kg: 1.5 });
    }
  });

  it('a model without a frame format reads what arrived the same way in both profiles', async () => {
    const answer = hexToBytes('20 20 31 2E 35 30 30');
    const compat = await read('urano', answer, 'compat');
    expect(compat.status).not.toBe('invalid');
    expect((await read('urano', answer)).compatCode).toBe(compat.compatCode);
  });
});
