import { ScalePortException, type ScalePortErrorCode } from '../../Exceptions/ScalePortException.js';
import type { ScaleTransport } from '../Base/ScaleTransport.js';
import { OptionalDeps } from '../OptionalDeps.js';

export type ScaleHandshake = 'none' | 'xon-xoff' | 'rts-cts' | 'dtr-dsr';

export interface SerialSettings {
  baudRate: number;
  dataBits: 7 | 8;
  parity: 'none' | 'even' | 'odd' | 'mark' | 'space';
  stopBits: 1 | 1.5 | 2;
  handshake: ScaleHandshake;
}

type Callback = (error?: Error | null) => void;

/** The part of a `serialport` instance this transport uses. */
interface SerialPortLike {
  readonly isOpen: boolean;
  open(callback: Callback): void;
  set(options: { dtr: boolean }, callback: Callback): void;
  write(data: Uint8Array): boolean;
  drain(callback: Callback): void;
  flush(callback: Callback): void;
  close(callback: Callback): void;
  on(event: 'data', listener: (chunk: Uint8Array) => void): this;
  on(event: 'error', listener: (error: Error) => void): this;
}

type SerialPortClass = new (options: Record<string, unknown>) => SerialPortLike;

const BUSY = /access denied|ebusy|resource busy|locked|in use/i;

const call = (run: (callback: Callback) => void) =>
  new Promise<void>((resolve, reject) => run((error) => (error ? reject(error) : resolve())));

/** Serial port through `serialport` (loaded on open, or injected in `deps.serialport`). */
export class SerialTransport implements ScaleTransport {
  private port: SerialPortLike | null = null;
  private readonly listeners = new Set<(bytes: Uint8Array) => void>();

  constructor(
    readonly id: string,
    private readonly path: string,
    private readonly settings: Readonly<SerialSettings>,
    private readonly injected?: unknown,
  ) {}

  get isOpen(): boolean {
    return this.port?.isOpen ?? false;
  }

  async open(): Promise<void> {
    if (this.isOpen) return;
    const mod = (await OptionalDeps.load('serialport', 'a porta serial', this.injected)) as { SerialPort?: SerialPortClass };
    if (typeof mod.SerialPort !== 'function') {
      throw new ScalePortException('PORT_NOT_FOUND', { port: this.id }, new TypeError('serialport sem a classe SerialPort'));
    }

    const { baudRate, dataBits, parity, stopBits, handshake } = this.settings;
    // nova instância a cada abertura: a antiga pode ter caído com o cabo
    const port = new mod.SerialPort({
      path: this.path,
      baudRate,
      dataBits,
      parity,
      stopBits,
      rtscts: handshake === 'rts-cts',
      xon: handshake === 'xon-xoff',
      xoff: handshake === 'xon-xoff',
      autoOpen: false,
    });
    port.on('data', (chunk) => this.listeners.forEach((listener) => listener(new Uint8Array(chunk))));
    // sem ouvinte o erro derrubaria o processo, a queda aparece no isOpen
    port.on('error', () => {});

    try {
      await call((done) => port.open(done));
    } catch (error) {
      throw this.openError(error);
    }
    this.port = port;
    // o serialport não tem fluxo DTR/DSR automático, só sobe o DTR
    if (handshake === 'dtr-dsr') {
      await call((done) => port.set({ dtr: true }, done)).catch(async (error: unknown) => {
        await this.close();
        throw this.openError(error);
      });
    }
  }

  async write(bytes: Uint8Array): Promise<void> {
    const port = this.openPort();
    port.write(bytes);
    await call((done) => port.drain(done));
  }

  onData(listener: (bytes: Uint8Array) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  async flush(): Promise<void> {
    const port = this.openPort();
    await call((done) => port.flush(done));
  }

  async close(): Promise<void> {
    const port = this.port;
    this.port = null;
    if (port?.isOpen) await call((done) => port.close(done));
  }

  private openPort(): SerialPortLike {
    if (!this.port?.isOpen) throw new ScalePortException('PORT_CLOSED', { port: this.id });
    return this.port;
  }

  private openError(error: unknown): ScalePortException {
    const text = error instanceof Error ? error.message : String(error);
    // shortcut: todo erro que não é de porta ocupada vira "não encontrada", separar quando aparecer outro texto real
    const code: ScalePortErrorCode = BUSY.test(text) ? 'PORT_BUSY' : 'PORT_NOT_FOUND';
    return new ScalePortException(code, { port: this.id }, error);
  }
}
