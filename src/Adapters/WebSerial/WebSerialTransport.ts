import { ScaleConfigException } from '../../Exceptions/ScaleConfigException.js';
import { ScalePortException } from '../../Exceptions/ScalePortException.js';
import type { ScaleTransport } from '../Base/ScaleTransport.js';
import type { SerialSettings } from '../Serial/SerialTransport.js';

/** The part of a Web Serial `SerialPort` (`navigator.serial`) this transport uses. */
export interface WebSerialPortLike {
  readonly readable: ReadableStream<Uint8Array> | null;
  readonly writable: WritableStream<Uint8Array> | null;
  open(options: {
    baudRate: number;
    dataBits?: number;
    stopBits?: number;
    parity?: 'none' | 'even' | 'odd';
    flowControl?: 'none' | 'hardware';
  }): Promise<void>;
  close(): Promise<void>;
  setSignals?(signals: { dataTerminalReady?: boolean }): Promise<void>;
}

const PARITY_LABEL: Record<string, string> = { mark: 'Marca', space: 'Espaço' };

/**
 * Serial port through the browser Web Serial API (Chrome and Edge). The app picks the port (`navigator.serial.requestPort()`)
 * and passes it here, in `bridge.transport`. No mark/space parity, no 1.5 stop bit and no XON/XOFF: the browser has none of them.
 */
export class WebSerialTransport implements ScaleTransport {
  private reader: ReadableStreamDefaultReader<Uint8Array> | null = null;
  private reading: Promise<void> | null = null;
  private connected = false;
  private readonly listeners = new Set<(bytes: Uint8Array) => void>();

  constructor(
    private readonly port: WebSerialPortLike,
    private readonly settings: Readonly<SerialSettings>,
    readonly id = 'WEBSERIAL',
  ) {
    const { parity, stopBits, handshake } = settings;
    if (parity === 'mark' || parity === 'space') {
      throw new ScaleConfigException({ reason: `O navegador não aceita a paridade ${PARITY_LABEL[parity]}. Use o Agente Albsys para esta balança.` });
    }
    if (stopBits === 1.5) throw new ScaleConfigException({ reason: 'O navegador não aceita 1,5 bit de parada. Use o Agente Albsys para esta balança.' });
    if (handshake === 'xon-xoff') throw new ScaleConfigException({ reason: 'O navegador não aceita o controle de fluxo XON/XOFF. Use o Agente Albsys para esta balança.' });
  }

  get isOpen(): boolean {
    return this.connected;
  }

  async open(): Promise<void> {
    if (this.connected) return;
    const { baudRate, dataBits, parity, stopBits, handshake } = this.settings;
    try {
      await this.port.open({
        baudRate,
        dataBits,
        stopBits,
        parity: parity as 'none' | 'even' | 'odd',
        flowControl: handshake === 'rts-cts' ? 'hardware' : 'none',
      });
    } catch (error) {
      // já aberta por esta página (outra sessão no mesmo port) segue, o resto é outro programa ou porta sumida
      if (!(error instanceof Error && error.name === 'InvalidStateError' && this.port.readable)) throw this.openError(error);
    }
    this.connected = true;
    if (handshake === 'dtr-dsr') await this.port.setSignals?.({ dataTerminalReady: true });
    this.reading = this.readLoop();
  }

  async write(bytes: Uint8Array): Promise<void> {
    const writable = this.connected ? this.port.writable : null;
    if (!writable) throw new ScalePortException('PORT_CLOSED', { port: this.id });
    const writer = writable.getWriter();
    try {
      await writer.write(bytes);
    } catch (error) {
      this.connected = false;
      throw new ScalePortException('PORT_CLOSED', { port: this.id }, error);
    } finally {
      writer.releaseLock();
    }
  }

  onData(listener: (bytes: Uint8Array) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  // a Web Serial não limpa o buffer do sistema: o laço de leitura já consome tudo e a sessão zera o dela
  async flush(): Promise<void> {}

  async close(): Promise<void> {
    if (!this.reading) return;
    this.connected = false;
    await this.reader?.cancel().catch(() => {});
    await this.reading;
  }

  private async readLoop(): Promise<void> {
    const readable = this.port.readable;
    if (!readable) return;
    const reader = (this.reader = readable.getReader());
    try {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        if (value?.length) this.listeners.forEach((listener) => listener(Uint8Array.from(value)));
      }
    } catch {
      // cabo puxado ou porta caiu: fecha aqui para a próxima leitura conseguir reabrir
    } finally {
      reader.releaseLock();
      this.reader = null;
      await this.port.close().catch(() => {});
      // só depois de fechar: um open() no meio acharia a porta ainda aberta pela Web Serial
      this.reading = null;
      this.connected = false;
    }
  }

  private openError(error: unknown): ScalePortException {
    const name = error instanceof Error ? error.name : '';
    // InvalidStateError/NetworkError: a porta existe mas outro programa (agente, programa da balança) está com ela
    return new ScalePortException(name === 'NotFoundError' ? 'PORT_NOT_FOUND' : 'PORT_BUSY', { port: this.id }, error);
  }
}
