import { describe, expect, it } from 'vitest';
import { MemoryTransport } from '../../../src/Adapters/Memory/MemoryTransport.js';
import { ScaleLib } from '../../../src/Facade/ScaleLib.js';
import { hexToBytes } from '../../Support/compatCase.js';

const frame = hexToBytes('02 30 31 35 30 30 03');

describe('Session reopen', () => {
  it('the port drops by itself: status says closed and the next reading reopens', async () => {
    const transport = new MemoryTransport([frame, frame]);
    const scale = ScaleLib.make({ model: 'toledo', transport, timeouts: { readMs: 150 } });
    expect((await scale.read()).status).toBe('ok');
    transport.drop();
    expect(scale.status().open).toBe(false);
    expect((await scale.read()).status).toBe('ok');
    expect(transport.openCount).toBe(2);
    expect(scale.status().open).toBe(true);
  });

  it('reopening fails again = port error, once per reading', async () => {
    const transport = new MemoryTransport([frame]);
    const scale = ScaleLib.make({ model: 'toledo', transport, timeouts: { readMs: 150 } });
    await scale.read();
    transport.drop();
    let opens = 0;
    transport.open = async () => {
      opens++;
      throw new Error('port gone');
    };
    await expect(scale.read()).rejects.toThrow('port gone');
    expect(opens).toBe(1);
  });

  it('close() closes, and the next reading opens again', async () => {
    const transport = new MemoryTransport([frame, frame]);
    const scale = ScaleLib.make({ model: 'toledo', transport, timeouts: { readMs: 150 } });
    await scale.read();
    await scale.close();
    expect(scale.status().open).toBe(false);
    expect((await scale.read()).status).toBe('ok');
  });
});
