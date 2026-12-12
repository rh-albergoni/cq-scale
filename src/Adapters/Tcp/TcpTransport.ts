import { Socket } from 'node:net';
import { ScalePortException } from '../../Exceptions/ScalePortException.js';
import type { ScaleTransport } from '../Base/ScaleTransport.js';

/** Scale on the network (`TCP:host:port`). The connection stays up between readings. */
export class TcpTransport implements ScaleTransport {
  private socket: Socket | null = null;
  private readonly listeners = new Set<(bytes: Uint8Array) => void>();

  constructor(
    readonly id: string,
    private readonly host: string,
    private readonly tcpPort: number,
    private readonly connectMs: number,
  ) {}

  get isOpen(): boolean {
    return this.socket !== null && !this.socket.destroyed && this.socket.readyState === 'open';
  }

  async open(): Promise<void> {
    if (this.isOpen) return;
    const socket = new Socket();
    socket.setNoDelay(true);
    socket.on('data', (chunk: Uint8Array) => this.listeners.forEach((listener) => listener(new Uint8Array(chunk))));
    await new Promise<void>((resolve, reject) => {
      const fail = (cause: unknown) => {
        socket.destroy();
        reject(new ScalePortException('PORT_NOT_FOUND', { port: this.id }, cause));
      };
      const timer = setTimeout(() => fail(new Error(`sem conexão em ${this.connectMs} ms`)), this.connectMs);
      socket.once('error', (error) => {
        clearTimeout(timer);
        fail(error);
      });
      socket.connect(this.tcpPort, this.host, () => {
        clearTimeout(timer);
        socket.removeAllListeners('error');
        // sem ouvinte o erro derrubaria o processo, a queda aparece no isOpen
        socket.on('error', () => {});
        resolve();
      });
    });
    socket.setKeepAlive(true);
    this.socket = socket;
  }

  async write(bytes: Uint8Array): Promise<void> {
    const socket = this.socket;
    if (!socket || !this.isOpen) throw new ScalePortException('PORT_CLOSED', { port: this.id });
    await new Promise<void>((resolve, reject) => socket.write(bytes, (error) => (error ? reject(error) : resolve())));
  }

  onData(listener: (bytes: Uint8Array) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** TCP has no buffer to drop here, the session clears what it already got. */
  async flush(): Promise<void> {}

  async close(): Promise<void> {
    const socket = this.socket;
    this.socket = null;
    if (!socket || socket.destroyed) return;
    await new Promise<void>((resolve) => socket.end(resolve));
    socket.destroy();
  }
}
