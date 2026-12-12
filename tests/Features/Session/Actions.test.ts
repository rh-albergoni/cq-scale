import { describe, expect, it, vi } from 'vitest';
import { MemoryTransport, type MemoryAnswer } from '../../../src/Adapters/Memory/MemoryTransport.js';
import type { ScaleBridge } from '../../../src/Facade/BridgeValidator.js';
import { ScaleLib } from '../../../src/Facade/ScaleLib.js';
import { bytesToHex, hexToBytes } from '../../Support/compatCase.js';

const setup = (answers: MemoryAnswer[] = [], model: ScaleBridge['model'] = 'toledo') => {
  const transport = new MemoryTransport(answers);
  return { transport, scale: ScaleLib.make({ model, transport, timeouts: { readMs: 150 } }) };
};

describe('Session price per kg', () => {
  it('Toledo: STX + cents + ETX, ACK in time = true', async () => {
    const { scale, transport } = setup([hexToBytes('06')]);
    expect(await scale.sendPricePerKg(12.99)).toBe(true);
    expect(transport.written.map(bytesToHex)).toEqual(['02 30 30 31 32 39 39 03']);
  });

  it('Ramuza: same command, ACK = true', async () => {
    const { scale } = setup([hexToBytes('06')], 'ramuza');
    expect(await scale.sendPricePerKg(12.99)).toBe(true);
  });

  it('no answer = false, not an error', async () => {
    const { scale } = setup([null]);
    expect(await scale.sendPricePerKg(12.99)).toBe(false);
  });

  it('ACK with something after it (echo, CR) = false', async () => {
    const { scale } = setup([[hexToBytes('06'), hexToBytes('0D')]]);
    expect(await scale.sendPricePerKg(12.99)).toBe(false);
  });

  it('a 7 digit price keeps the first six (compat)', async () => {
    const transport = new MemoryTransport([null]);
    const scale = ScaleLib.make({ model: 'toledo', transport, profile: 'compat', timeouts: { readMs: 150 } });
    await scale.sendPricePerKg(12345.67);
    expect(transport.written.map(bytesToHex)).toEqual(['02 31 32 33 34 35 36 03']);
  });

  it('other models = NOT_SUPPORTED, the port is not touched', async () => {
    const { scale, transport } = setup([], 'filizola');
    await expect(scale.sendPricePerKg(12.99)).rejects.toMatchObject({ code: 'NOT_SUPPORTED' });
    expect(transport.openCount).toBe(0);
  });

  it('a negative price = INVALID_CONFIG', async () => {
    const { scale } = setup();
    await expect(scale.sendPricePerKg(-1)).rejects.toMatchObject({ code: 'INVALID_CONFIG' });
  });

  it('the ACK left from the price does not leak into the next reading', async () => {
    const { scale } = setup([[hexToBytes('06'), hexToBytes('02 30 31 35 30 30 03')], hexToBytes('02 30 32 30 30 30 03')]);
    expect(await scale.sendPricePerKg(12.99)).toBe(false);
    expect((await scale.read()).kgText).toBe('2.000');
  });
});

describe('Session tare, zero and display', () => {
  it.each([
    ['tare', '54'],
    ['zero', '5A'],
    ['display', '4C'],
  ] as const)('%s writes %s without purge and without reading an answer', async (action, hex) => {
    const { scale, transport } = setup([hexToBytes('06')]);
    await scale.open();
    const flush = vi.spyOn(transport, 'flush');
    await scale[action]();
    expect(transport.written.map(bytesToHex)).toEqual([hex]);
    expect(flush).not.toHaveBeenCalled();
  });

  it('opens the port when it is closed', async () => {
    const { scale, transport } = setup();
    await scale.tare();
    expect(transport.openCount).toBe(1);
  });

  it.each(['tare', 'zero', 'display'] as const)('%s on a model without it = NOT_SUPPORTED', async (action) => {
    const { scale, transport } = setup([], 'filizola');
    await expect(scale[action]()).rejects.toMatchObject({ code: 'NOT_SUPPORTED' });
    expect(transport.written).toEqual([]);
  });
});
