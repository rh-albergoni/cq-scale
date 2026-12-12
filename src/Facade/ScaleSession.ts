import type { ScaleTransport } from '../Adapters/Base/ScaleTransport.js';
import { PortQueue } from '../Adapters/PortQueue.js';
import { SimulatorTransport } from '../Adapters/Simulator/SimulatorTransport.js';
import { ScaleCancelledException } from '../Exceptions/ScaleCancelledException.js';
import { ScaleConfigException } from '../Exceptions/ScaleConfigException.js';
import { createProtocol } from '../Protocol/Base/ProtocolFactory.js';
import { toReading } from '../Protocol/Base/ReadingFactory.js';
import type { Interpretation, ScaleProtocolBase } from '../Protocol/Base/ScaleProtocolBase.js';
import { interpretIncomplete, knowsFrameEnd } from '../Protocol/Fixes/Fix01CompleteFrame.js';
import type { ScaleModel } from '../Protocol/ScaleModel.js';
import type { WeightReading } from '../Protocol/WeightReading.js';
import type { ScaleConfig, ScaleLogLevel } from './BridgeValidator.js';
import { StablePolicy } from './StablePolicy.js';

export interface ScaleSessionStatus {
  open: boolean;
  /** The last reading got at least one byte. */
  alive: boolean;
  lastReadingAt: number | null;
  port: string;
  model: ScaleModel;
}

export interface ScaleReadOptions {
  signal?: AbortSignal;
}

export interface ScaleStableOptions extends ScaleReadOptions {
  /** Equal `ok` readings in a row (same `kgText`). `1` = the first stable one. Default 2. */
  samples?: number;
  /** Total time. When it runs out the last reading comes back. Default 8000. */
  timeoutMs?: number;
}

export interface ScaleWatchOptions {
  /** Pause between requests of an on-demand scale. A continuous scale is only listened to. Default 300. */
  intervalMs?: number;
}

// contínua: guarda só o fim do que chegou, o resto é descartado
const BUFFER_LIMIT = 4096;
// shortcut: modelo sem fim de quadro documentado fecha depois de 100 ms sem byte, ajustar com hex de balança real
const IDLE_GAP_MS = 100;
// modelos de N linhas só valem quando as 3 últimas dão o mesmo peso
const LINES_THAT_MUST_MATCH = 3;
const NOTHING = new Uint8Array(0);
const NO_ANSWER: Interpretation = { code: -9, kgText: null };
const ACK = 0x06;
const DEFAULT_SAMPLES = 2;
const DEFAULT_STABLE_TIMEOUT_MS = 8000;
const DEFAULT_WATCH_INTERVAL_MS = 300;

const concat = (parts: readonly Uint8Array[]) => Uint8Array.from(parts.flatMap((part) => [...part]));
const toHex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0').toUpperCase()).join(' ');
const linesPerReading = (reads: string) => Number(/^lines:(\d+)$/.exec(reads)?.[1] ?? 1);
// macrotask entre pedidos: transporte que responde na hora não pode prender o event loop
const nextTurn = (signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal.aborted) return reject(new ScaleCancelledException({}, signal.reason));
    const onAbort = () => {
      clearTimeout(timer);
      reject(new ScaleCancelledException({}, signal.reason));
    };
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, 0);
    signal.addEventListener('abort', onAbort, { once: true });
  });
const checkPositiveInteger = (value: number, what: string) => {
  if (!Number.isInteger(value) || value <= 0) throw new ScaleConfigException({ reason: `${what} tem que ser um número inteiro maior que zero.` });
};

/** One scale on one port. Opens only on `open()` or on the first reading, one reading at a time per port. */
export class ScaleSession {
  private readonly protocol: ScaleProtocolBase;
  /** Waits for a complete frame only when the model says where it ends. */
  private readonly knowsFrameEnd: boolean;
  private buffer: Uint8Array = NOTHING;
  private lastByteAt = 0;
  private onBytes: (() => void) | null = null;
  private opening: Promise<void> | null = null;
  private lastReading: WeightReading | null = null;
  private stopListening: (() => void) | null = null;
  /** What `close()` cancels: reads, `readStable` and monitors running on this session. */
  private readonly cancelOnClose = new Set<() => void>();

  constructor(
    private readonly config: ScaleConfig,
    private readonly transport: ScaleTransport,
  ) {
    this.protocol = createProtocol(config.model, { position: config.position, profile: config.profile, fixes: config.fixes });
    this.knowsFrameEnd = knowsFrameEnd(this.protocol);
  }

  /** The simulated scale behind a `SIM:<model>` port (or a `SimulatorTransport` in `bridge.transport`), to change its scenario. `null` otherwise. */
  get simulator(): SimulatorTransport | null {
    return this.transport instanceof SimulatorTransport ? this.transport : null;
  }

  /** Opens the port and drops what was waiting in it. Calling it again with the port open does nothing. */
  open(): Promise<void> {
    // antes do isOpen: um transporte do app pode chegar já aberto
    this.stopListening ??= this.transport.onData((bytes) => this.receive(bytes));
    if (this.transport.isOpen) return Promise.resolve();
    this.opening ??= this.openNow().finally(() => (this.opening = null));
    return this.opening;
  }

  /** One request, one frame. A failed reading comes back as `no-response` or `invalid`, never as an error. */
  read(options: ScaleReadOptions = {}): Promise<WeightReading> {
    return this.untilClose(options.signal, (signal) => PortQueue.run(this.transport.id, () => this.readNow(signal), signal));
  }

  /** Reads until the weight settles (see `StablePolicy`), the time runs out or `signal` aborts (`CANCELLED`). */
  async readStable(options: ScaleStableOptions = {}): Promise<WeightReading> {
    const { samples = DEFAULT_SAMPLES, timeoutMs = DEFAULT_STABLE_TIMEOUT_MS, signal } = options;
    checkPositiveInteger(samples, 'O número de leituras iguais');
    checkPositiveInteger(timeoutMs, 'O tempo da leitura estável');
    const policy = new StablePolicy(samples);
    const deadline = Date.now() + timeoutMs;
    return this.untilClose(signal, async (linked) => {
      for (;;) {
        const reading = await this.read({ signal: linked });
        if (policy.shouldStop(reading) || Date.now() >= deadline) return reading;
        await nextTurn(linked);
      }
    });
  }

  /**
   * Calls `onReading` with every reading until the returned `stop()` or `close()`. Each reading waits its turn in the port queue.
   * A port error or a callback that throws is logged and the monitor goes on.
   */
  watch(onReading: (reading: WeightReading) => void, options: ScaleWatchOptions = {}): () => void {
    const { intervalMs = DEFAULT_WATCH_INTERVAL_MS } = options;
    checkPositiveInteger(intervalMs, 'O intervalo do monitor');
    const controller = new AbortController();
    const { signal } = controller;
    // contínua já manda sozinha: um quadro atrás do outro, sem pedido
    const pauseMs = this.config.info.continuous ? 0 : intervalMs;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const stop = () => {
      controller.abort();
      clearTimeout(timer);
      this.cancelOnClose.delete(stop);
    };
    this.cancelOnClose.add(stop);

    const tick = async () => {
      let pause = pauseMs;
      try {
        const reading = await this.read({ signal });
        if (signal.aborted) return;
        this.notify(onReading, reading);
      } catch (error) {
        if (signal.aborted) return;
        // porta caiu: tenta reabrir no próximo intervalo
        this.log('warn', 'watch.error', { code: (error as { code?: unknown } | null)?.code });
        pause = intervalMs;
      }
      if (!signal.aborted) timer = setTimeout(tick, pause);
    };
    void tick();
    return stop;
  }

  /** Shows the price on the scale display (Toledo and Ramuza). `true` only when the answer is exactly ACK in time. */
  async sendPricePerKg(price: number, options: ScaleReadOptions = {}): Promise<boolean> {
    const command = this.protocol.pricePerKgRequest(price);
    return this.untilClose(options.signal, (signal) =>
      PortQueue.run(
        this.transport.id,
        async () => {
          await this.open();
          await this.purge();
          await this.write(command);
          // eco ou CR depois do ACK dá false: espera a resposta inteira
          await this.waitBytes(0, true, signal, (now) => this.buffer.length > 0 && now - this.lastByteAt >= IDLE_GAP_MS);
          const answer = this.takeBuffer();
          this.log('info', 'price.done', { hex: toHex(answer) });
          return answer.length === 1 && answer[0] === ACK;
        },
        signal,
      ),
    );
  }

  /** Toggles the tare (Self-Checkout). No purge and no answer read. */
  async tare(): Promise<void> {
    return this.sendCommand(this.protocol.tareRequest());
  }

  /** Zeroes the scale (Self-Checkout). No purge and no answer read. */
  async zero(): Promise<void> {
    return this.sendCommand(this.protocol.zeroRequest());
  }

  /** Toggles the display (Self-Checkout). No purge and no answer read. */
  async display(): Promise<void> {
    return this.sendCommand(this.protocol.displayRequest());
  }

  /** Closes the port and cancels (`CANCELLED`) what is running on this session, monitors included. */
  async close(): Promise<void> {
    this.cancelOnClose.forEach((cancel) => cancel());
    // uma abertura em andamento terminaria depois e deixaria a porta aberta
    await this.opening?.catch(() => {});
    this.stopListening?.();
    this.stopListening = null;
    this.buffer = NOTHING;
    await this.transport.close();
  }

  status(): ScaleSessionStatus {
    return {
      open: this.transport.isOpen,
      alive: this.lastReading?.alive ?? false,
      lastReadingAt: this.lastReading?.at ?? null,
      port: this.transport.id,
      model: this.config.model,
    };
  }

  private async openNow(): Promise<void> {
    await this.transport.open();
    await this.purge();
  }

  private async readNow(signal?: AbortSignal): Promise<WeightReading> {
    const { info } = this.config;
    // porta que caiu reabre aqui uma vez, se falhar o erro de porta sobe
    await this.open();
    if (signal?.aborted) throw new ScaleCancelledException({}, signal.reason);
    // contínua não recebe pedido: hex vazio
    const request = info.continuous ? NOTHING : this.protocol.request();
    this.log('debug', 'read.start', { port: this.transport.id, model: info.model, hex: toHex(request) });
    if (info.purge) await this.purge();
    if (!info.continuous) await this.write(request);

    const reading = await this.collect(signal);
    this.lastReading = reading;
    this.log('info', 'read.done', { status: reading.status, hex: toHex(reading.raw) });
    return reading;
  }

  /** Runs `run` with a signal that aborts on `signal` or on `close()`. */
  private async untilClose<T>(signal: AbortSignal | undefined, run: (linked: AbortSignal) => Promise<T>): Promise<T> {
    const controller = new AbortController();
    const cancel = () => controller.abort(signal?.reason);
    if (signal?.aborted) cancel();
    signal?.addEventListener('abort', cancel, { once: true });
    this.cancelOnClose.add(cancel);
    try {
      return await run(controller.signal);
    } finally {
      signal?.removeEventListener('abort', cancel);
      this.cancelOnClose.delete(cancel);
    }
  }

  private sendCommand(command: Uint8Array): Promise<void> {
    return PortQueue.run(this.transport.id, async () => {
      await this.open();
      await this.write(command);
    });
  }

  // handshake sem sinal da balança (CTS baixo, XOFF) seguraria a escrita e a fila para sempre: desiste em readMs
  private async write(bytes: Uint8Array): Promise<void> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const giveUp = new Promise<void>((resolve) => (timer = setTimeout(resolve, this.config.timeouts.readMs)));
    try {
      await Promise.race([this.transport.write(bytes), giveUp]);
    } finally {
      clearTimeout(timer);
    }
  }

  private async purge(): Promise<void> {
    await this.transport.flush();
    this.buffer = NOTHING;
  }

  private receive(bytes: Uint8Array): void {
    const joined = concat([this.buffer, bytes]);
    this.buffer = joined.length > BUFFER_LIMIT ? joined.slice(-BUFFER_LIMIT) : joined;
    this.lastByteAt = Date.now();
    this.onBytes?.();
  }

  /** Waits until the frame (or the N lines) is complete or `readMs` runs out. */
  private async collect(signal?: AbortSignal): Promise<WeightReading> {
    const lines = linesPerReading(this.config.info.reads);
    const frames: Uint8Array[] = [];
    await this.waitBytes(this.config.info.waitAfterRequestMs, !this.knowsFrameEnd, signal, (now) => {
      this.takeFrames(frames, lines, now);
      return frames.length >= lines;
    });
    return this.finish(frames, lines);
  }

  /**
   * Resolves when `ready` says so or `readMs` (counted after `delayMs`) runs out. `idle` also checks again
   * `IDLE_GAP_MS` after the last byte, for answers with no known end.
   */
  private waitBytes(delayMs: number, idle: boolean, signal: AbortSignal | undefined, ready: (now: number) => boolean): Promise<void> {
    const earliest = Date.now() + delayMs;
    const deadline = earliest + this.config.timeouts.readMs;

    return new Promise<void>((resolve, reject) => {
      let timer: ReturnType<typeof setTimeout> | undefined;

      const done = () => {
        clearTimeout(timer);
        this.onBytes = null;
        signal?.removeEventListener('abort', onAbort);
      };
      // a porta fica aberta, a fila anda e o que chegou fica para a limpeza da próxima leitura
      const onAbort = () => {
        done();
        reject(new ScaleCancelledException({}, signal?.reason));
      };
      const check = () => {
        const now = Date.now();
        if (now < earliest) return schedule(earliest - now);
        if (ready(now) || now >= deadline) {
          done();
          return resolve();
        }
        const idleLeft = idle && this.buffer.length > 0 ? this.lastByteAt + IDLE_GAP_MS - now : Infinity;
        schedule(Math.min(deadline - now, idleLeft));
      };
      const schedule = (ms: number) => {
        clearTimeout(timer);
        timer = setTimeout(check, Math.max(ms, 0));
      };

      if (signal?.aborted) return onAbort();
      signal?.addEventListener('abort', onAbort, { once: true });
      this.onBytes = check;
      check();
    });
  }

  private takeFrames(frames: Uint8Array[], lines: number, now: number): void {
    if (!this.knowsFrameEnd) {
      if (this.buffer.length > 0 && now - this.lastByteAt >= IDLE_GAP_MS) frames.push(this.takeBuffer());
      return;
    }
    while (frames.length < lines) {
      const split = this.protocol.frame(this.buffer);
      if (split === null) return;
      frames.push(split.frame);
      this.buffer = split.rest;
    }
  }

  private finish(frames: Uint8Array[], lines: number): WeightReading {
    const options = { divisor: this.config.divisor, minKg: this.config.minKg, fixes: this.protocol.fixes };
    if (frames.length >= lines) return toReading(this.interpretLines(frames), concat(frames), true, Date.now(), options);

    // tempo acabou: a leitura consome o que chegou, como a origem
    const raw = concat([...frames, this.takeBuffer()]);
    if (raw.length === 0) return toReading(NO_ANSWER, raw, false, Date.now(), options);
    // N linhas incompletas é erro, uma só vai para o intérprete do jeito que chegou (sem o FIX-01)
    return toReading(lines > 1 ? NO_ANSWER : interpretIncomplete(this.protocol, raw), raw, true, Date.now(), options);
  }

  private interpretLines(frames: Uint8Array[]): Interpretation {
    const results = frames.map((frame) => this.protocol.interpret(frame));
    const last = results.at(-1)!;
    if (results.length === 1) return last;
    const failed = results.find((result) => result.error !== undefined);
    if (failed !== undefined) return failed;
    const matching = results.slice(-LINES_THAT_MUST_MATCH);
    return matching.every((result) => result.code === last.code) ? last : { code: -1, kgText: null };
  }

  private takeBuffer(): Uint8Array {
    const taken = this.buffer;
    this.buffer = NOTHING;
    return taken;
  }

  // callback do app que lança não pode parar o monitor
  private notify(onReading: (reading: WeightReading) => void, reading: WeightReading): void {
    try {
      onReading(reading);
    } catch (error) {
      this.log('warn', 'watch.callback', { error: error instanceof Error ? error.message : String(error) });
    }
  }

  // logger do app que lança não pode derrubar a leitura
  private log(level: ScaleLogLevel, msg: string, data: Record<string, unknown>): void {
    try {
      this.config.logger?.(level, msg, data);
    } catch {
      // ignorado de propósito
    }
  }
}
