import { createServer, type Server, type Socket } from 'node:net';

/** What the fake scale does with each request. */
export type FakeTcpMode =
  | { kind: 'answer'; bytes: Uint8Array }
  | { kind: 'mute' }
  /** Sends `bytes` and closes the connection. */
  | { kind: 'close-mid'; bytes: Uint8Array }
  /** Sends each chunk `gapMs` apart. */
  | { kind: 'chunks'; chunks: Uint8Array[]; gapMs: number };

/** Network scale on port 0 of localhost. `received` keeps every request. */
export class FakeTcpScale {
  readonly received: Uint8Array[] = [];
  connections = 0;
  private server: Server | null = null;
  private readonly sockets = new Set<Socket>();

  constructor(public mode: FakeTcpMode) {}

  async start(): Promise<number> {
    const server = createServer((socket) => {
      this.connections++;
      this.sockets.add(socket);
      socket.on('close', () => this.sockets.delete(socket));
      socket.on('data', (chunk: Uint8Array) => {
        this.received.push(new Uint8Array(chunk));
        void this.reply(socket);
      });
    });
    this.server = server;
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    return (server.address() as { port: number }).port;
  }

  async stop(): Promise<void> {
    this.sockets.forEach((socket) => socket.destroy());
    await new Promise<void>((resolve) => (this.server ? this.server.close(() => resolve()) : resolve()));
  }

  private async reply(socket: Socket): Promise<void> {
    const mode = this.mode;
    if (mode.kind === 'answer') socket.write(mode.bytes);
    if (mode.kind === 'close-mid') socket.end(mode.bytes);
    if (mode.kind === 'chunks') {
      for (const chunk of mode.chunks) {
        await new Promise((resolve) => setTimeout(resolve, mode.gapMs));
        socket.write(chunk);
      }
    }
  }
}
