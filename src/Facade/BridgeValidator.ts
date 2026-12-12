import type { ScaleTransport } from '../Adapters/Base/ScaleTransport.js';
import { PortResolver, type ResolvedPort } from '../Adapters/PortResolver.js';
import type { ScaleHandshake, SerialSettings } from '../Adapters/Serial/SerialTransport.js';
import { ScaleConfigException } from '../Exceptions/ScaleConfigException.js';
import type { ScalePosition } from '../Protocol/Base/GenericParser.js';
import type { ScaleProfile } from '../Protocol/Base/ScaleProtocolBase.js';
import { DEFAULT_PROFILE, type ScaleFixOverrides } from '../Protocol/Fixes/ScaleFixes.js';
import { ScaleModels, type ScaleModel, type ScaleModelInfo } from '../Protocol/ScaleModel.js';

export type { ScaleProfile };
export type ScaleLogLevel = 'debug' | 'info' | 'warn' | 'error';
export type ScaleLogger = (level: ScaleLogLevel, msg: string, data?: Record<string, unknown>) => void;

export interface ScaleTimeouts {
  /** Time for one reading, from the request to the complete frame. */
  readMs: number;
  /** Time to connect a TCP scale. */
  connectMs: number;
}

/** What the app passes to `ScaleLib.make`. Only `model` and `port` (or `transport`) are required. */
export interface ScaleBridge {
  model: ScaleModel;
  /** `COM3`, `/dev/ttyUSB0`, `TCP:192.168.0.50:4001`. Not needed with `transport`. */
  port?: string;
  /** The app's own transport (Bluetooth, Web Serial). Wins over `port`. */
  transport?: ScaleTransport;
  /** Missing fields come from the model defaults. */
  serial?: Partial<SerialSettings>;
  /** Default `recommended` (the fixes the PDV needs). `compat` reads like the original component. */
  profile?: ScaleProfile;
  /** Single fixes on or off over the profile (`{ 'FIX-05': false }`). */
  fixes?: ScaleFixOverrides;
  timeouts?: Partial<ScaleTimeouts>;
  /** Power of ten for a scale that sends an integer (`1000` = grams to kg). */
  divisor?: number;
  /** Where the weight is in the frame: none, generic, Marte and Libratek use start and length, Lenke only start. */
  position?: ScalePosition;
  /** Weight below this marks `belowMin: true`. Nothing else changes. */
  minKg?: number;
  logger?: ScaleLogger;
  /** Modules the app already loaded (`serialport` packed by Electron its own way). */
  deps?: { serialport?: unknown };
}

/** The bridge checked and with every default filled. */
export interface ScaleConfig {
  model: ScaleModel;
  info: Readonly<ScaleModelInfo>;
  /** `null` when the app brings its own `transport`. */
  port: ResolvedPort | null;
  transport?: ScaleTransport;
  serial: SerialSettings;
  profile: ScaleProfile;
  fixes?: ScaleFixOverrides;
  timeouts: ScaleTimeouts;
  divisor: number;
  position?: ScalePosition;
  minKg: number;
  logger?: ScaleLogger;
  deps: { serialport?: unknown };
}

const BAUD_RATES = [1200, 2400, 4800, 9600, 19200, 38400, 57600, 115200];
const DATA_BITS = [7, 8];
const PARITIES = ['none', 'even', 'odd', 'mark', 'space'];
const STOP_BITS = [1, 1.5, 2];
const HANDSHAKES: ScaleHandshake[] = ['none', 'xon-xoff', 'rts-cts', 'dtr-dsr'];
const PROFILES: ScaleProfile[] = ['compat', 'recommended'];
const DIVISORS = [1, 10, 100, 1000, 10000];
// o mesmo segundo que a origem força em toda leitura
const DEFAULT_TIMEOUTS: ScaleTimeouts = { readMs: 1000, connectMs: 3000 };

const isPositiveInteger = (value: unknown) => Number.isInteger(value) && (value as number) > 0;

/** Checks the bridge and fills the model defaults. Every problem goes in one `INVALID_CONFIG`. */
export function parseBridge(bridge: ScaleBridge): ScaleConfig {
  const problems: string[] = [];
  const check = (ok: boolean, problem: string) => ok || problems.push(problem);

  const info = Object.hasOwn(ScaleModels, bridge.model) ? ScaleModels[bridge.model] : undefined;
  check(info !== undefined, `O modelo ${String(bridge.model)} não existe.`);
  check(bridge.transport !== undefined || (typeof bridge.port === 'string' && bridge.port.trim() !== ''), 'Informe a porta da balança.');

  const defaults = info?.serialDefaults;
  const serial: SerialSettings = {
    baudRate: defaults?.baudRate ?? 9600,
    dataBits: defaults?.dataBits ?? 8,
    parity: defaults?.parity ?? 'none',
    stopBits: defaults?.stopBits ?? 1,
    handshake: defaults?.flowControl ?? 'none',
    ...bridge.serial,
  };
  check(BAUD_RATES.includes(serial.baudRate), `A velocidade ${serial.baudRate} não vale. Use uma destas: ${BAUD_RATES.join(', ')}.`);
  check(DATA_BITS.includes(serial.dataBits), 'Os bits de dados têm que ser 7 ou 8.');
  check(PARITIES.includes(serial.parity), `A paridade ${serial.parity} não vale.`);
  check(STOP_BITS.includes(serial.stopBits), 'O bit de parada tem que ser 1, 1.5 ou 2.');
  check(HANDSHAKES.includes(serial.handshake), `O controle de fluxo ${serial.handshake} não vale.`);

  const profile = bridge.profile ?? DEFAULT_PROFILE;
  check(PROFILES.includes(profile), `O perfil ${profile} não existe. Use compat ou recommended.`);

  const timeouts = { ...DEFAULT_TIMEOUTS, ...bridge.timeouts };
  check(isPositiveInteger(timeouts.readMs) && isPositiveInteger(timeouts.connectMs), 'Os tempos têm que ser em milissegundos, maiores que zero.');

  const divisor = bridge.divisor ?? 1;
  check(DIVISORS.includes(divisor), `O divisor tem que ser um destes: ${DIVISORS.join(', ')}.`);
  const minKg = bridge.minKg ?? 0;
  check(Number.isFinite(minKg) && minKg >= 0, 'O peso mínimo não pode ser negativo.');

  if (problems.length > 0) throw new ScaleConfigException({ reason: problems.join(' ') });

  return {
    model: bridge.model,
    info: info!,
    port: bridge.transport === undefined ? PortResolver.resolve(bridge.port!) : null,
    transport: bridge.transport,
    serial,
    profile,
    fixes: bridge.fixes,
    timeouts,
    divisor,
    position: bridge.position,
    minKg,
    logger: bridge.logger,
    deps: bridge.deps ?? {},
  };
}
