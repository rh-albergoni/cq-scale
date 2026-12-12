import { describe, expect, it, vi } from 'vitest';
import { ScaleLib } from '../../../src/Facade/ScaleLib.js';

const PORTS = [
  { path: 'COM3', manufacturer: 'wch.cn', vendorId: '1A86', productId: '7523', friendlyName: 'USB-SERIAL CH340 (COM3)', pnpId: 'USB\\VID_1A86', serialNumber: 'X' },
  { path: '/dev/ttyS0' },
];

describe('ScaleLib.listPorts', () => {
  it('lists through SerialPort.list() and never opens a port', async () => {
    const SerialPort = vi.fn() as unknown as { list: () => Promise<unknown[]> };
    SerialPort.list = vi.fn(async () => PORTS);
    const ports = await ScaleLib.listPorts({ deps: { serialport: { SerialPort } } });
    expect(ports).toEqual([
      { path: 'COM3', manufacturer: 'wch.cn', vendorId: '1A86', productId: '7523', friendlyName: 'USB-SERIAL CH340 (COM3)' },
      { path: '/dev/ttyS0', manufacturer: undefined, vendorId: undefined, productId: undefined, friendlyName: undefined },
    ]);
    expect(SerialPort).not.toHaveBeenCalled();
  });

  it('a module without SerialPort.list = DEPENDENCY_LOAD_FAILED', async () => {
    await expect(ScaleLib.listPorts({ deps: { serialport: {} } })).rejects.toMatchObject({ code: 'DEPENDENCY_LOAD_FAILED' });
  });

  it('works with the real serialport installed (dev)', async () => {
    expect(Array.isArray(await ScaleLib.listPorts())).toBe(true);
  });
});
