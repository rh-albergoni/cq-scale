import { describe, expect, it } from 'vitest';
import { MemoryTransport } from '../../../src/Adapters/Memory/MemoryTransport.js';
import { bytesToHex, hexToBytes } from '../../Support/compatCase.js';

const settle = () => new Promise((resolve) => setTimeout(resolve, 10));

describe('Memory transport', () => {
  it('answers each write in order, in chunks, and records the writes', async () => {
    const transport = new MemoryTransport([hexToBytes('01'), [hexToBytes('02'), hexToBytes('03')], null]);
    const got: string[] = [];
    transport.onData((bytes) => got.push(bytesToHex(bytes)));
    await transport.open();
    await transport.write(hexToBytes('05'));
    await transport.write(hexToBytes('57'));
    await transport.write(hexToBytes('05'));
    await settle();
    expect(got).toEqual(['01', '02', '03']);
    expect(transport.written.map(bytesToHex)).toEqual(['05', '57', '05']);
  });

  it('writing while closed is PORT_CLOSED', async () => {
    await expect(new MemoryTransport().write(hexToBytes('05'))).rejects.toMatchObject({ code: 'PORT_CLOSED' });
  });

  it('push sends bytes only while open, unsubscribe stops them', async () => {
    const transport = new MemoryTransport();
    const got: string[] = [];
    const stop = transport.onData((bytes) => got.push(bytesToHex(bytes)));
    transport.push(hexToBytes('AA'));
    await transport.open();
    transport.push(hexToBytes('BB'));
    stop();
    transport.push(hexToBytes('CC'));
    expect(got).toEqual(['BB']);
  });

  it('drop closes like a pulled cable, open counts the reopen', async () => {
    const transport = new MemoryTransport();
    await transport.open();
    await transport.open();
    transport.drop();
    expect(transport.isOpen).toBe(false);
    await transport.open();
    expect(transport.openCount).toBe(2);
  });
});
