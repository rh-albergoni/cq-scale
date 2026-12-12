import { ScalePortException } from '../../Exceptions/ScalePortException.js';
import { ScaleResponder, type SimulatorScenario } from '../../Protocol/Simulator/ScaleResponder.js';
import { ScaleModels, type ScaleModel } from '../../Protocol/ScaleModel.js';
import type { ScaleTransport } from '../Base/ScaleTransport.js';

export interface SimulatorOptions {
  /** Default: a stable 1 kg. */
  scenario?: SimulatorScenario;
  /** Pieces each answer arrives in. Default 1. */
  split?: number;
  /** Wait before answering. Default 0. */
  delayMs?: number;
  id?: string;
}

const STX = 0x02;
const ETX = 0x03;
const ACK = 0x06;
// shortcut: uma contínua manda um quadro a cada 100 ms, a velocidade real da porta não é simulada
const CONTINUOUS_EVERY_MS = 100;

/** A scale of `model` in memory: answers its request with the `ScaleResponder`. A continuous model sends by itself while open. */
export class SimulatorTransport implements ScaleTransport {
  readonly id: string;
  split: number;
  delayMs: number;
  private scenario: SimulatorScenario = { kg: 1 };
  private readonly responder: ScaleResponder;
  private connected = false;
  /** Bumped on close: an answer still on its way from before is dropped. */
  private generation = 0;
  private continuousTimer: ReturnType<typeof setInterval> | undefined;
  private readonly listeners = new Set<(bytes: Uint8Array) => void>();

  constructor(
    readonly model: ScaleModel,
    options: SimulatorOptions = {},
  ) {
    this.responder = ScaleResponder.for(model);
    this.id = options.id ?? `SIM:${model}`;
    this.split = options.split ?? 1;
    this.delayMs = options.delayMs ?? 0;
    if (options.scenario !== undefined) this.setScenario(options.scenario);
  }

  get isOpen(): boolean {
    return this.connected;
  }

  /** Takes effect on the next answer. A state the model lacks throws here, not at the reading. */
  setScenario(scenario: SimulatorScenario): void {
    this.responder.respond(scenario);
    this.scenario = scenario;
  }

  async open(): Promise<void> {
    if (this.connected) return;
    this.connected = true;
    if (ScaleModels[this.model].continuous) this.continuousTimer = setInterval(() => this.answer(this.responder.respond(this.scenario)), CONTINUOUS_EVERY_MS);
  }

  async write(bytes: Uint8Array): Promise<void> {
    if (!this.connected) throw new ScalePortException('PORT_CLOSED', { port: this.id });
    const request = ScaleModels[this.model].request;
    if (request.length > 0 && bytes.length === request.length && bytes.every((byte, i) => byte === request[i])) {
      this.answer(this.responder.respond(this.scenario));
    } else if (this.isPriceRequest(bytes)) {
      this.answer(Uint8Array.of(ACK));
    }
  }

  onData(listener: (bytes: Uint8Array) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  async flush(): Promise<void> {}

  async close(): Promise<void> {
    this.connected = false;
    this.generation++;
    clearInterval(this.continuousTimer);
  }

  private isPriceRequest(bytes: Uint8Array): boolean {
    return ScaleModels[this.model].features.pricePerKg && bytes[0] === STX && bytes.at(-1) === ETX;
  }

  /** After `delayMs`, in `split` pieces, each one in its own tick like a real port. */
  private answer(bytes: Uint8Array): void {
    if (bytes.length === 0) return;
    const generation = this.generation;
    const pieces = Math.max(1, Math.min(Math.trunc(this.split), bytes.length));
    const size = Math.ceil(bytes.length / pieces);
    const chunks = Array.from({ length: Math.ceil(bytes.length / size) }, (_, i) => bytes.slice(i * size, (i + 1) * size));
    chunks.forEach((chunk, i) => {
      setTimeout(() => {
        if (this.connected && generation === this.generation) this.listeners.forEach((listener) => listener(chunk));
      }, this.delayMs + i);
    });
  }
}
