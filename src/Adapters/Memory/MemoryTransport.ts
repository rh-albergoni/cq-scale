import { ScalePortException } from '../../Exceptions/ScalePortException.js';
import type { ScaleTransport } from '../Base/ScaleTransport.js';

/** What the scale answers to one request: bytes, bytes in chunks, or `null` for silence. */
export type MemoryAnswer = Uint8Array | readonly Uint8Array[] | null;

/** Scripted scale in memory: one answer per write, in order. Records every write. For tests and for the app. */
export class MemoryTransport implements ScaleTransport {
  readonly written: Uint8Array[] = [];
  openCount = 0;
  private connected = false;
  private readonly answers: MemoryAnswer[];
  private readonly listeners = new Set<(bytes: Uint8Array) => void>();

  constructor(answers: readonly MemoryAnswer[] = [], readonly id = 'MEMORY') {
    this.answers = [...answers];
  }

  get isOpen(): boolean {
    return this.connected;
  }

  async open(): Promise<void> {
    if (!this.connected) this.openCount++;
    this.connected = true;
  }

  async write(bytes: Uint8Array): Promise<void> {
    if (!this.connected) throw new ScalePortException('PORT_CLOSED', { port: this.id });
    this.written.push(Uint8Array.from(bytes));
    const answer = this.answers.shift() ?? null;
    if (answer === null) return;
    const chunks = answer instanceof Uint8Array ? [answer] : answer;
    // depois do write, como uma porta de verdade: cada pedaço num tique próprio
    void chunks.reduce<Promise<void>>((previous, chunk) => previous.then(() => tick()).then(() => this.push(chunk)), Promise.resolve());
  }

  onData(listener: (bytes: Uint8Array) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  async flush(): Promise<void> {}

  async close(): Promise<void> {
    this.connected = false;
  }

  /** Bytes the scale sends now (a continuous scale, or noise). Ignored while closed. */
  push(bytes: Uint8Array): void {
    if (this.connected) this.listeners.forEach((listener) => listener(Uint8Array.from(bytes)));
  }

  /** The port drops by itself, like a pulled cable. */
  drop(): void {
    this.connected = false;
  }
}

const tick = () => new Promise<void>((resolve) => setTimeout(resolve, 0));
