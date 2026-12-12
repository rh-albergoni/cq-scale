import { describe, expect, it } from 'vitest';
import { MemoryTransport } from '../../../src/Adapters/Memory/MemoryTransport.js';
import { ScaleLib } from '../../../src/Facade/ScaleLib.js';
import { hexToBytes } from '../../Support/compatCase.js';

const timeouts = { readMs: 150 };

describe('Session queue', () => {
  it('two readings at the same time on the same port come out in order, bytes never mixed', async () => {
    const transport = new MemoryTransport([
      [hexToBytes('02 30 31'), hexToBytes('35 30 30 03')],
      [hexToBytes('02 30 32'), hexToBytes('30 30 30 03')],
    ]);
    const scale = ScaleLib.make({ model: 'toledo', transport, timeouts });
    const [first, second] = await Promise.all([scale.read(), scale.read()]);
    expect([first.compatCode, second.compatCode]).toEqual([1.5, 2]);
    expect(transport.written).toHaveLength(2);
  });

  it('two sessions on the same port share the queue', async () => {
    const transport = new MemoryTransport([hexToBytes('02 30 31 35 30 30 03'), hexToBytes('02 30 32 30 30 30 03')], 'SHARED');
    const a = ScaleLib.make({ model: 'toledo', transport, timeouts });
    const b = ScaleLib.make({ model: 'toledo', transport, timeouts });
    const order: string[] = [];
    await Promise.all([a.read().then(() => order.push('a')), b.read().then(() => order.push('b'))]);
    expect(order).toEqual(['a', 'b']);
  });

  it('different ports read in parallel', async () => {
    const slow = ScaleLib.make({ model: 'toledo', transport: new MemoryTransport([null], 'PORT-A'), timeouts });
    const fast = ScaleLib.make({ model: 'toledo', transport: new MemoryTransport([hexToBytes('02 30 31 35 30 30 03')], 'PORT-B'), timeouts });
    const started = Date.now();
    const order: string[] = [];
    await Promise.all([slow.read().then(() => order.push('slow')), fast.read().then(() => order.push('fast'))]);
    expect(order).toEqual(['fast', 'slow']);
    expect(Date.now() - started).toBeLessThan(290);
  });

  it('a reading that throws does not lock the next one', async () => {
    const transport = new MemoryTransport([hexToBytes('02 30 31 35 30 30 03')]);
    const scale = ScaleLib.make({ model: 'toledo', transport, timeouts });
    const open = transport.open.bind(transport);
    transport.open = async () => {
      transport.open = open;
      throw new Error('first open fails');
    };
    await expect(scale.read()).rejects.toThrow('first open fails');
    expect((await scale.read()).compatCode).toBe(1.5);
  });
});
