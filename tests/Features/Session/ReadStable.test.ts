import { describe, expect, it } from 'vitest';
import { MemoryTransport, type MemoryAnswer } from '../../../src/Adapters/Memory/MemoryTransport.js';
import { ScaleLib } from '../../../src/Facade/ScaleLib.js';
import { hexToBytes } from '../../Support/compatCase.js';

// Toledo protocolo B: STX + 5 dígitos (gramas) + ETX, ou letras de estado
const kg = (digits: string) => Uint8Array.from([0x02, ...Array.from(digits, (c) => c.charCodeAt(0)), 0x03]);
const UNSTABLE = kg('IIIII');
const NEGATIVE = kg('NNNNN');
const OVERLOAD = kg('SSSSS');

const scaleWith = (answers: MemoryAnswer[], readMs = 60) => {
  const transport = new MemoryTransport(answers);
  return { transport, scale: ScaleLib.make({ model: 'toledo', transport, timeouts: { readMs } }) };
};

describe('Session readStable', () => {
  it('N equal ok readings: returns the last one, never an average', async () => {
    const { scale, transport } = scaleWith([UNSTABLE, kg('01500'), kg('01505'), kg('01505')]);
    const reading = await scale.readStable({ samples: 2 });
    expect(reading).toMatchObject({ status: 'ok', kgText: '1.505' });
    expect(transport.written).toHaveLength(4);
  });

  it('samples 1 = the first stable reading', async () => {
    const { scale, transport } = scaleWith([UNSTABLE, UNSTABLE, kg('02000'), kg('02000')]);
    expect(await scale.readStable({ samples: 1 })).toMatchObject({ status: 'ok', kgText: '2.000' });
    expect(transport.written).toHaveLength(3);
  });

  it('negative returns at once', async () => {
    const { scale, transport } = scaleWith([UNSTABLE, NEGATIVE, kg('01500'), kg('01500')]);
    expect((await scale.readStable()).status).toBe('negative');
    expect(transport.written).toHaveLength(2);
  });

  it('overload returns at once', async () => {
    const { scale } = scaleWith([OVERLOAD]);
    expect((await scale.readStable()).status).toBe('overload');
  });

  it('two no-response in a row = no-response (scale off)', async () => {
    const { scale, transport } = scaleWith([null, kg('01500'), null, null, kg('01500')]);
    expect((await scale.readStable({ samples: 2 })).status).toBe('no-response');
    expect(transport.written).toHaveLength(4);
  });

  it('unstable, not-ready and 0 go on until the time runs out, then the last reading comes back', async () => {
    const answers = [UNSTABLE, kg('CCCCC'), kg('00000'), ...Array<Uint8Array>(500).fill(UNSTABLE)];
    const { scale, transport } = scaleWith(answers);
    const started = Date.now();
    const reading = await scale.readStable({ timeoutMs: 150 });
    expect(reading.status).toBe('unstable');
    expect(Date.now() - started).toBeGreaterThanOrEqual(150);
    expect(transport.written.length).toBeGreaterThan(3);
  });

  it('aborted signal = CANCELLED', async () => {
    const { scale } = scaleWith([UNSTABLE, UNSTABLE, UNSTABLE], 5000);
    const controller = new AbortController();
    const pending = scale.readStable({ signal: controller.signal });
    setTimeout(() => controller.abort(), 20);
    await expect(pending).rejects.toMatchObject({ code: 'CANCELLED' });
  });

  it('samples and timeoutMs must be positive integers', async () => {
    const { scale } = scaleWith([]);
    await expect(scale.readStable({ samples: 0 })).rejects.toMatchObject({ code: 'INVALID_CONFIG' });
    await expect(scale.readStable({ timeoutMs: 1.5 })).rejects.toMatchObject({ code: 'INVALID_CONFIG' });
  });

  it('a frame in chunks still counts', async () => {
    const { scale } = scaleWith([[hexToBytes('02 30 31'), hexToBytes('35 30 30 03')], kg('01500')]);
    expect((await scale.readStable()).kgText).toBe('1.500');
  });

  it('an instant transport does not hold the event loop: a timer set meanwhile runs before it ends', async () => {
    const { scale } = scaleWith(Array<Uint8Array>(5000).fill(UNSTABLE));
    let timerRan = false;
    let immediateRan = false;
    const pending = scale.readStable({ timeoutMs: 200 }).then(() => [timerRan, immediateRan]);
    setTimeout(() => (timerRan = true), 0);
    setImmediate(() => (immediateRan = true));
    expect(await pending).toEqual([true, true]);
  });

  it('close() during the pause between requests = CANCELLED and no timer left', async () => {
    const { scale } = scaleWith(Array<Uint8Array>(5000).fill(UNSTABLE));
    const pending = scale.readStable({ timeoutMs: 5000 });
    setTimeout(() => void scale.close(), 20);
    await expect(pending).rejects.toMatchObject({ code: 'CANCELLED' });
  });
});
