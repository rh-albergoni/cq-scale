import { describe, expect, it } from 'vitest';
import { WebSerialTransport, type WebSerialPortLike } from '../../../src/Adapters/WebSerial/WebSerialTransport.js';
import type { SerialSettings } from '../../../src/Adapters/Serial/SerialTransport.js';
import { ScaleResponder } from '../../../src/Protocol/Simulator/ScaleResponder.js';
import { makeScale, makeWebSerialScale } from '../../../src/web.js';

const SETTINGS: SerialSettings = { baudRate: 9600, dataBits: 8, parity: 'none', stopBits: 1, handshake: 'none' };

/** Web Serial `SerialPort` falso: cada escrita responde como a balança do modelo. */
class FakePort implements WebSerialPortLike {
  readable: ReadableStream<Uint8Array> | null = null;
  writable: WritableStream<Uint8Array> | null = null;
  opened: Parameters<WebSerialPortLike['open']>[0] | null = null;
  signals: unknown = null;
  openError: Error | null = null;
  private controller: ReadableStreamDefaultController<Uint8Array> | null = null;

  constructor(private readonly answer: (bytes: Uint8Array) => Uint8Array | null) {}

  async open(options: Parameters<WebSerialPortLike['open']>[0]): Promise<void> {
    if (this.openError) throw this.openError;
    if (this.readable) throw Object.assign(new Error('already open'), { name: 'InvalidStateError' });
    this.opened = options;
    this.readable = new ReadableStream({ start: (controller) => void (this.controller = controller) });
    this.writable = new WritableStream({
      write: (bytes) => {
        const reply = this.answer(bytes);
        if (reply) setTimeout(() => this.controller?.enqueue(reply), 0);
      },
    });
  }

  async close(): Promise<void> {
    this.readable = this.writable = null;
    this.controller = null;
  }

  async setSignals(signals: unknown): Promise<void> {
    this.signals = signals;
  }

  /** Cabo puxado: o leitor termina com erro. */
  pull(): void {
    this.controller?.error(new Error('device lost'));
  }
}

const toledo = (kg: number) => new FakePort(() => ScaleResponder.for('toledo').respond({ kg }));

describe('Web Serial transport', () => {
  it('reads a stable weight through makeScale', async () => {
    const port = toledo(1.25);
    const scale = makeScale({ model: 'toledo', transport: new WebSerialTransport(port, SETTINGS) });
    const reading = await scale.readStable({ samples: 2, timeoutMs: 2000 });
    expect(reading.status).toBe('ok');
    expect(Number(reading.kgText)).toBe(1.25);
    expect(port.opened).toMatchObject({ baudRate: 9600, dataBits: 8, parity: 'none', stopBits: 1, flowControl: 'none' });
    await scale.close();
    expect(port.readable).toBeNull();
  });

  it('rts-cts opens with hardware flow and dtr-dsr raises DTR', async () => {
    const rts = toledo(1);
    await new WebSerialTransport(rts, { ...SETTINGS, handshake: 'rts-cts' }).open();
    expect(rts.opened?.flowControl).toBe('hardware');
    const dtr = toledo(1);
    await new WebSerialTransport(dtr, { ...SETTINGS, handshake: 'dtr-dsr' }).open();
    expect(dtr.signals).toEqual({ dataTerminalReady: true });
  });

  it('a port taken by another program = PORT_BUSY, a missing one = PORT_NOT_FOUND', async () => {
    const busy = toledo(1);
    busy.openError = Object.assign(new Error('Failed to open serial port.'), { name: 'NetworkError' });
    await expect(new WebSerialTransport(busy, SETTINGS).open()).rejects.toMatchObject({ code: 'PORT_BUSY' });
    const gone = toledo(1);
    gone.openError = Object.assign(new Error('gone'), { name: 'NotFoundError' });
    await expect(new WebSerialTransport(gone, SETTINGS).open()).rejects.toMatchObject({ code: 'PORT_NOT_FOUND' });
  });

  it('a pulled cable closes the transport and the next reading opens again', async () => {
    const port = toledo(2);
    const transport = new WebSerialTransport(port, SETTINGS);
    const scale = makeScale({ model: 'toledo', transport });
    expect((await scale.read()).status).toBe('ok');
    port.pull();
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(transport.isOpen).toBe(false);
    expect(Number((await scale.read()).kgText)).toBe(2);
    await scale.close();
  });

  it('refuses what the browser cannot do', () => {
    const port = toledo(1);
    expect(() => new WebSerialTransport(port, { ...SETTINGS, parity: 'mark' })).toThrow(/paridade Marca/);
    expect(() => new WebSerialTransport(port, { ...SETTINGS, stopBits: 1.5 })).toThrow(/1,5 bit/);
    expect(() => new WebSerialTransport(port, { ...SETTINGS, handshake: 'xon-xoff' })).toThrow(/XON\/XOFF/);
  });

  it('makeWebSerialScale opens with the model defaults and the overrides', async () => {
    const port = toledo(3);
    const scale = makeWebSerialScale(port, { model: 'toledo', serial: { baudRate: 4800 } });
    expect((await scale.read()).kgText).toBe('3.000');
    expect(port.opened).toMatchObject({ baudRate: 4800, flowControl: 'none' });
    await scale.close();
  });

  it('makeScale without a transport is a config error', () => {
    expect(() => makeScale({ model: 'toledo', port: 'COM1' })).toThrow(/transporte/);
  });
});
