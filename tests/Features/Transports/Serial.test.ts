import { SerialPortMock } from 'serialport';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { OptionalDeps } from '../../../src/Adapters/OptionalDeps.js';
import { SerialTransport, type SerialSettings } from '../../../src/Adapters/Serial/SerialTransport.js';
import { ScaleLib } from '../../../src/Facade/ScaleLib.js';
import { bytesToHex, hexToBytes } from '../../Support/compatCase.js';

// o binding do próprio serialport: importar o pacote do mock direto daria outra cópia (ESM e CJS)
const MockBinding = SerialPortMock.binding;
const SETTINGS: SerialSettings = { baudRate: 9600, dataBits: 8, parity: 'none', stopBits: 1, handshake: 'none' };

/** Keeps the instances so the test can reach the mock port. */
const opened: Array<SerialPortMock & { options: Record<string, unknown> }> = [];
class SpyPort extends SerialPortMock {
  constructor(options: ConstructorParameters<typeof SerialPortMock>[0]) {
    super(options);
    opened.push(this as never);
  }
}
const deps = { SerialPort: SpyPort };
const last = () => opened.at(-1)!;

afterEach(() => {
  MockBinding.reset();
  opened.length = 0;
});

describe('Serial transport', () => {
  it('opens with the bridge serial, sends and gets data', async () => {
    MockBinding.createPort('COM21', { echo: false, record: true });
    const transport = new SerialTransport('COM21', 'COM21', { ...SETTINGS, baudRate: 2400, handshake: 'xon-xoff' }, deps);
    const got: string[] = [];
    transport.onData((bytes) => got.push(bytesToHex(bytes)));
    await transport.open();
    expect(transport.isOpen).toBe(true);
    expect(last().settings).toMatchObject({ path: 'COM21', baudRate: 2400, dataBits: 8, parity: 'none', stopBits: 1, xon: true, xoff: true, rtscts: false });

    await transport.write(hexToBytes('05'));
    expect(bytesToHex(new Uint8Array(last().port!.recording))).toBe('05');
    last().port!.emitData(Buffer.from([0x02, 0x03]));
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(got).toEqual(['02 03']);
    await transport.close();
    expect(transport.isOpen).toBe(false);
  });

  it('dtr-dsr raises DTR after opening', async () => {
    MockBinding.createPort('COM22', { echo: false });
    const set = vi.spyOn(SpyPort.prototype, 'set');
    const transport = new SerialTransport('COM22', 'COM22', { ...SETTINGS, handshake: 'dtr-dsr' }, deps);
    await transport.open();
    expect(set).toHaveBeenCalledWith({ dtr: true }, expect.any(Function));
    expect(last().settings).toMatchObject({ rtscts: false, xon: false });
    set.mockRestore();
    await transport.close();
  });

  it('a port that does not exist = PORT_NOT_FOUND', async () => {
    const transport = new SerialTransport('COM23', 'COM23', SETTINGS, deps);
    await expect(transport.open()).rejects.toMatchObject({ code: 'PORT_NOT_FOUND' });
  });

  it('a port in use = PORT_BUSY', async () => {
    MockBinding.createPort('COM24', { echo: false });
    const first = new SerialTransport('COM24', 'COM24', SETTINGS, deps);
    await first.open();
    const second = new SerialTransport('COM24', 'COM24', SETTINGS, deps);
    await expect(second.open()).rejects.toMatchObject({ code: 'PORT_BUSY' });
    await first.close();
  });

  it('the port closing by itself shows up in isOpen and the session reopens it', async () => {
    MockBinding.createPort('COM25', { echo: false });
    const scale = ScaleLib.make({ model: 'toledo', port: 'COM25', timeouts: { readMs: 100 }, deps: { serialport: deps } });
    await scale.open();
    await new Promise<void>((resolve) => last().close(() => resolve()));
    expect(scale.status().open).toBe(false);
    await scale.read();
    expect(opened).toHaveLength(2);
    expect(scale.status().open).toBe(true);
    await scale.close();
  });

  it('writing with the port closed = PORT_CLOSED', async () => {
    const transport = new SerialTransport('COM26', 'COM26', SETTINGS, deps);
    await expect(transport.write(hexToBytes('05'))).rejects.toMatchObject({ code: 'PORT_CLOSED' });
  });

  it('serialport loads by itself when not injected', async () => {
    const mod = (await OptionalDeps.load('serialport', 'a porta serial')) as { SerialPort?: unknown };
    expect(typeof mod.SerialPort).toBe('function');
  });

  it('a missing package = DEPENDENCY_MISSING', async () => {
    await expect(OptionalDeps.load('nope-not-installed' as never, 'teste')).rejects.toMatchObject({ code: 'DEPENDENCY_MISSING' });
  });
});
