import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryTransport, type MemoryAnswer } from '../../../src/Adapters/Memory/MemoryTransport.js';
import type { ScaleBridge } from '../../../src/Facade/BridgeValidator.js';
import { ScaleLib } from '../../../src/Facade/ScaleLib.js';
import type { WeightReading } from '../../../src/Protocol/WeightReading.js';

const kg = (digits: string) => Uint8Array.from([0x02, ...Array.from(digits, (c) => c.charCodeAt(0)), 0x03]);
const text = (value: string) => Uint8Array.from(value, (c) => c.charCodeAt(0));

const READ_MS = 100;
const INTERVAL_MS = 300;

const setup = (answers: MemoryAnswer[], model: ScaleBridge['model'] = 'toledo', extra: Partial<ScaleBridge> = {}) => {
  const transport = new MemoryTransport(answers);
  const scale = ScaleLib.make({ model, transport, timeouts: { readMs: READ_MS }, ...extra });
  const readings: WeightReading[] = [];
  return { transport, scale, readings, collect: (r: WeightReading) => readings.push(r) };
};

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('Session watch', () => {
  it('on demand: one request per interval, every reading reaches the callback', async () => {
    const { scale, transport, readings, collect } = setup([kg('01000'), kg('02000'), kg('03000')]);
    const stop = scale.watch(collect, { intervalMs: INTERVAL_MS });
    await vi.advanceTimersByTimeAsync(10);
    expect(readings.map((r) => r.kgText)).toEqual(['1.000']);
    await vi.advanceTimersByTimeAsync(INTERVAL_MS);
    expect(readings.map((r) => r.kgText)).toEqual(['1.000', '2.000']);
    await vi.advanceTimersByTimeAsync(INTERVAL_MS);
    expect(transport.written).toHaveLength(3);
    stop();
  });

  it('stop() leaves no timer alive and no request goes out after it', async () => {
    const { scale, transport, collect } = setup([kg('01000'), kg('02000')]);
    const stop = scale.watch(collect, { intervalMs: INTERVAL_MS });
    await vi.advanceTimersByTimeAsync(10);
    stop();
    expect(vi.getTimerCount()).toBe(0);
    await vi.advanceTimersByTimeAsync(INTERVAL_MS * 5);
    expect(transport.written).toHaveLength(1);
  });

  it('stop() in the middle of a reading cancels it and leaves no timer', async () => {
    const { scale, readings, collect } = setup([null]);
    const stop = scale.watch(collect, { intervalMs: INTERVAL_MS });
    await vi.advanceTimersByTimeAsync(READ_MS / 2);
    stop();
    await vi.advanceTimersByTimeAsync(0);
    expect(vi.getTimerCount()).toBe(0);
    expect(readings).toEqual([]);
  });

  it('a callback that throws does not stop the monitor', async () => {
    const { scale, transport } = setup([kg('01000'), kg('02000')]);
    const callback = vi.fn(() => {
      throw new Error('falha do app');
    });
    const stop = scale.watch(callback, { intervalMs: INTERVAL_MS });
    await vi.advanceTimersByTimeAsync(INTERVAL_MS + 10);
    expect(callback).toHaveBeenCalledTimes(2);
    expect(transport.written).toHaveLength(2);
    stop();
  });

  it('pulled cable: the monitor goes on and reopens the port', async () => {
    const { scale, transport, readings, collect } = setup([kg('01000'), kg('02000')]);
    const stop = scale.watch(collect, { intervalMs: INTERVAL_MS });
    await vi.advanceTimersByTimeAsync(10);
    transport.drop();
    await vi.advanceTimersByTimeAsync(INTERVAL_MS);
    expect(readings.map((r) => r.kgText)).toEqual(['1.000', '2.000']);
    expect(transport.openCount).toBe(2);
    stop();
  });

  it('a port error is not thrown, the next interval tries again', async () => {
    const { scale, transport, readings, collect } = setup([kg('01000')]);
    const open = vi.spyOn(transport, 'open').mockRejectedValueOnce(Object.assign(new Error('ocupada'), { code: 'PORT_BUSY' }));
    const stop = scale.watch(collect, { intervalMs: INTERVAL_MS });
    await vi.advanceTimersByTimeAsync(10);
    expect(readings).toEqual([]);
    await vi.advanceTimersByTimeAsync(INTERVAL_MS);
    expect(readings.map((r) => r.kgText)).toEqual(['1.000']);
    expect(open).toHaveBeenCalledTimes(2);
    stop();
  });

  it('waits while a reading is in the queue', async () => {
    const { scale, transport, collect } = setup([null, kg('01000')]);
    const reading = scale.read();
    const stop = scale.watch(collect, { intervalMs: INTERVAL_MS });
    await vi.advanceTimersByTimeAsync(READ_MS / 2);
    expect(transport.written).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(READ_MS);
    expect((await reading).status).toBe('no-response');
    expect(transport.written).toHaveLength(2);
    stop();
  });

  it('continuous model: only listens, never writes', async () => {
    const { scale, transport, readings, collect } = setup([], 'lider');
    const stop = scale.watch(collect, { intervalMs: INTERVAL_MS });
    await vi.advanceTimersByTimeAsync(1);
    transport.push(text('\x0101.250 E\x02'));
    await vi.advanceTimersByTimeAsync(1);
    transport.push(text('\x0101.300 E\x02'));
    await vi.advanceTimersByTimeAsync(1);
    expect(readings.map((r) => r.kg)).toEqual([1.25, 1.3]);
    expect(transport.written).toEqual([]);
    stop();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('intervalMs must be a positive integer', () => {
    const { scale, collect } = setup([]);
    expect(() => scale.watch(collect, { intervalMs: 0 })).toThrow(expect.objectContaining({ code: 'INVALID_CONFIG' }));
  });
});
