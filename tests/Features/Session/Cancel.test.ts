import { describe, expect, it } from 'vitest';
import { MemoryTransport } from '../../../src/Adapters/Memory/MemoryTransport.js';
import { ScaleLib } from '../../../src/Facade/ScaleLib.js';
import { hexToBytes } from '../../Support/compatCase.js';

describe('Session cancel', () => {
  it('abort while waiting in the queue = CANCELLED, the reading ahead goes on', async () => {
    const transport = new MemoryTransport([hexToBytes('02 30 31 35 30 30 03')]);
    const scale = ScaleLib.make({ model: 'toledo', transport, timeouts: { readMs: 150 } });
    const controller = new AbortController();
    const first = scale.read();
    const second = scale.read({ signal: controller.signal });
    controller.abort();
    await expect(second).rejects.toMatchObject({ code: 'CANCELLED' });
    expect((await first).compatCode).toBe(1.5);
    expect(transport.written).toHaveLength(1);
  });

  it('an already aborted signal never writes', async () => {
    const transport = new MemoryTransport();
    const scale = ScaleLib.make({ model: 'toledo', transport });
    await expect(scale.read({ signal: AbortSignal.abort() })).rejects.toMatchObject({ code: 'CANCELLED' });
    expect(transport.written).toEqual([]);
  });

  it('abort in the middle of the wait = CANCELLED, the port stays open and the queue is free', async () => {
    const transport = new MemoryTransport([null, hexToBytes('02 30 32 30 30 30 03')]);
    const scale = ScaleLib.make({ model: 'toledo', transport, timeouts: { readMs: 5000 } });
    const controller = new AbortController();
    const started = Date.now();
    const pending = scale.read({ signal: controller.signal });
    setTimeout(() => controller.abort(), 20);
    await expect(pending).rejects.toMatchObject({ code: 'CANCELLED' });
    expect(Date.now() - started).toBeLessThan(1000);
    expect(scale.status().open).toBe(true);
    expect((await scale.read()).compatCode).toBe(2);
    expect(transport.openCount).toBe(1);
  });

  it('close() in the middle of a reading = CANCELLED right away and the port stays closed', async () => {
    const transport = new MemoryTransport([null]);
    const scale = ScaleLib.make({ model: 'toledo', transport, timeouts: { readMs: 5000 } });
    const started = Date.now();
    const pending = scale.read();
    setTimeout(() => void scale.close(), 20);
    await expect(pending).rejects.toMatchObject({ code: 'CANCELLED' });
    expect(Date.now() - started).toBeLessThan(1000);
    expect(scale.status().open).toBe(false);
  });

  it('close() stops a running watch: no request and no reopen after it', async () => {
    const transport = new MemoryTransport([null, null, null]);
    const scale = ScaleLib.make({ model: 'toledo', transport, timeouts: { readMs: 50 } });
    scale.watch(() => {}, { intervalMs: 10 });
    await new Promise((resolve) => setTimeout(resolve, 20));
    await scale.close();
    const written = transport.written.length;
    await new Promise((resolve) => setTimeout(resolve, 150));
    expect(transport.written).toHaveLength(written);
    expect(scale.status().open).toBe(false);
    expect(transport.openCount).toBe(1);
  });

  it('close() during a slow open leaves the port closed', async () => {
    let finishOpen!: () => void;
    const transport = new MemoryTransport();
    const open = transport.open.bind(transport);
    transport.open = () => new Promise<void>((resolve) => (finishOpen = () => void open().then(resolve)));
    const scale = ScaleLib.make({ model: 'toledo', transport });
    const opening = scale.open();
    const closing = scale.close();
    finishOpen();
    await opening;
    await closing;
    expect(scale.status().open).toBe(false);
  });

  it('a write that never ends (flow control held) gives up in readMs and frees the queue', async () => {
    const transport = new MemoryTransport();
    transport.write = () => new Promise<void>(() => {});
    const scale = ScaleLib.make({ model: 'toledo', transport, timeouts: { readMs: 50 } });
    const started = Date.now();
    expect((await scale.read()).status).toBe('no-response');
    expect((await scale.read()).status).toBe('no-response');
    expect(Date.now() - started).toBeLessThan(1000);
  });
});
