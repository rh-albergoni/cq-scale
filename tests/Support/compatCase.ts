import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { ScalePosition } from '../../src/Protocol/Base/GenericParser.js';
import { createProtocol } from '../../src/Protocol/Base/ProtocolFactory.js';
import { toReading } from '../../src/Protocol/Base/ReadingFactory.js';
import type { ScaleProfile } from '../../src/Protocol/Base/ScaleProtocolBase.js';
import { fromCompatName, type ScaleModel } from '../../src/Protocol/ScaleModel.js';
import type { WeightReading } from '../../src/Protocol/WeightReading.js';

export const GOLDEN_DIR = fileURLToPath(new URL('../Fixtures/golden', import.meta.url));

export interface ExpectedResponse {
  hex: string;
  /** Number the original parser returned. Absent when it threw. */
  weight?: number;
  /** Class of the exception that escaped (text before the `:`). */
  error?: string;
}

export interface CompatCase {
  name: string;
  model: ScaleModel;
  position?: ScalePosition;
  pricePerKg?: number;
  sendsRequest: boolean;
  responses: Uint8Array[];
  /** Everything the original wrote to the port, request and price included. */
  requestBytes: Uint8Array;
  expected: { label: string; responses: ExpectedResponse[] };
}

type Json = Record<string, unknown>;

export const hexToBytes = (hex: string) => Uint8Array.from(hex.split(/\s+/).filter(Boolean), (b) => Number.parseInt(b, 16));
export const bytesToHex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0').toUpperCase()).join(' ');

const readJson = (dir: string, file: string) => JSON.parse(readFileSync(join(dir, file), 'utf8')) as Json;

export function listCaseNames(): string[] {
  return readdirSync(GOLDEN_DIR).sort();
}

/** Reads one golden case, turning the original names into the package ones. */
export function loadCompatCase(name: string): CompatCase {
  const dir = join(GOLDEN_DIR, name);
  const input = readJson(dir, 'input.json');
  const expected = readJson(dir, 'expected.json');

  const model = fromCompatName(String(input.Modelo));
  if (model === undefined) throw new Error(`${name}: unknown model ${String(input.Modelo)}`);

  const hasPosition = input.PosIni !== undefined || input.PosFim !== undefined;
  return {
    name,
    model,
    position: hasPosition ? { start: Number(input.PosIni ?? 0), length: Number(input.PosFim ?? 0) } : undefined,
    pricePerKg: input.EnviarPrecoKg === undefined ? undefined : Number(input.EnviarPrecoKg),
    sendsRequest: input.SolicitarPeso === true,
    responses: (input.Respostas as string[]).map(hexToBytes),
    requestBytes: new Uint8Array(readFileSync(join(dir, 'request.bin'))),
    expected: {
      label: String(expected.ModeloStr),
      responses: (expected.Respostas as Json[]).map((r) => ({
        hex: String(r.Hex),
        weight: r.Peso === undefined ? undefined : Number(r.Peso),
        error: r.Erro === undefined ? undefined : String(r.Erro).split(':')[0],
      })),
    },
  };
}

/** The responses of a golden case read in order by one instance of `profile`, like the golden does (sticky state shows). */
export function readCase(name: string, profile: ScaleProfile): WeightReading[] {
  const c = loadCompatCase(name);
  const protocol = createProtocol(c.model, { position: c.position, profile });
  return c.responses.map((response) => toReading(protocol.interpret(response), response, response.length > 0, 0, { fixes: protocol.fixes }));
}

/** Just the `compatCode`s of the golden expected file. */
export const goldenCodes = (name: string) => loadCompatCase(name).expected.responses.map((r) => r.weight);
