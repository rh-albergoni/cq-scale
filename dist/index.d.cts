/** Stable model name. This is the value apps store, never the ordinal. */
declare const ScaleModel: {
    readonly NONE: "none";
    readonly FILIZOLA: "filizola";
    readonly TOLEDO: "toledo";
    readonly TOLEDO_2090: "toledo-2090";
    readonly TOLEDO_2180: "toledo-2180";
    readonly URANO: "urano";
    readonly LUCASTEC: "lucastec";
    readonly MAGNA: "magna";
    readonly DIGITRON: "digitron";
    readonly MAGELLAN: "magellan";
    readonly URANO_POP: "urano-pop";
    readonly LIDER: "lider";
    readonly RINNERT: "rinnert";
    readonly MULLER: "muller";
    readonly SATURNO: "saturno";
    readonly AFTS: "afts";
    readonly GENERIC: "generic";
    readonly LIBRATEK: "libratek";
    readonly MICHELETTI: "micheletti";
    readonly ALFA: "alfa";
    readonly TOLEDO_9091: "toledo-9091";
    readonly WEIGHTECH_WT1000: "weightech-wt1000";
    readonly MAREL_CG62XL: "marel-cg62xl";
    readonly WEIGHTECH_WT3000_ABS: "weightech-wt3000-abs";
    readonly TOLEDO_2090N: "toledo-2090n";
    readonly TOLEDO_BCS21: "toledo-bcs21";
    readonly PRECISION: "precision";
    readonly DIGITRON_UL: "digitron-ul";
    readonly LIBRATEK_WT3000IR: "libratek-wt3000ir";
    readonly TOLEDO_TI420: "toledo-ti420";
    readonly WEIGHTECH_WT27R_ETH: "weightech-wt27r-eth";
    readonly CAPITAL: "capital";
    readonly MARTE: "marte";
    readonly LENKE_LK2500: "lenke-lk2500";
    readonly WEIGH_TRU_TEST: "weigh-tru-test";
    readonly URANO_UDC: "urano-udc";
    readonly SICILIANO: "siciliano";
    readonly TRENTIN: "trentin";
    readonly WEIGHTECH_WT3000IR_ABS: "weightech-wt3000ir-abs";
    readonly RAMUZA: "ramuza";
};
type ScaleModel = (typeof ScaleModel)[keyof typeof ScaleModel];
/**
 * How the model reads: one answer, a loop (done by `readStable`, not by `read`) or N lines per reading.
 */
type ScaleReadMode = 'single' | 'retry-unstable' | 'retry-until-positive' | `lines:${number}`;
interface ScaleSerialDefaults {
    baudRate: number;
    dataBits: 7 | 8;
    parity: 'none' | 'even' | 'odd';
    stopBits: 1 | 2;
    flowControl: 'none' | 'xon-xoff';
}
interface ScaleFeatures {
    pricePerKg: boolean;
    tare: boolean;
    zero: boolean;
    display: boolean;
}
interface ScaleModelInfo {
    model: ScaleModel;
    /** Position in the original list (0–39). Kept only for migration, never stored. */
    ordinal: number;
    /** Name used by the original component and by old configs (`balToledo`). */
    compatName: string;
    /** Label the original component returns. Repeated on purpose (`Generica`, `Urano`). */
    compatLabel: string;
    /** pt-BR label for a select. */
    label: string;
    /** Bytes sent to ask for the weight. Empty = the scale sends by itself. */
    request: readonly number[];
    /** Sends the weight without being asked. */
    continuous: boolean;
    serialDefaults: Readonly<ScaleSerialDefaults>;
    features: Readonly<ScaleFeatures>;
    reads: ScaleReadMode;
    /** Clears what is waiting in the port before asking. `false` = an old answer may be read. */
    purge: boolean;
    /** Wait between the request and the read. 0 = the session default. */
    waitAfterRequestMs: number;
    /** Reads the serial port directly, skipping the common read path (over TCP it is not verified). */
    serialOnly: boolean;
}
/** Registry by stable name. */
declare const ScaleModels: Readonly<Record<ScaleModel, Readonly<ScaleModelInfo>>>;
/** `'balToledo'` → `'toledo'`. Unknown name → `undefined`. */
declare function fromCompatName(compatName: string): ScaleModel | undefined;
/** `2` → `'toledo'`. Unknown ordinal → `undefined`. */
declare function fromOrdinal(ordinal: number): ScaleModel | undefined;
/** Every model in ordinal order, for a select. */
declare function listModels(): readonly Readonly<ScaleModelInfo>[];

/** Result of one reading. Compare by value (`'ok'`), never by position. */
declare const WeightStatus: {
    /** Valid weight, 0 included (empty plate). */
    readonly OK: "ok";
    readonly UNSTABLE: "unstable";
    readonly NEGATIVE: "negative";
    readonly OVERLOAD: "overload";
    /** Zero capture or calibration error. */
    readonly NOT_READY: "not-ready";
    /** Nothing arrived in time. */
    readonly NO_RESPONSE: "no-response";
    /** Bytes arrived but they are not a frame of the model. */
    readonly INVALID: "invalid";
};
type WeightStatus = (typeof WeightStatus)[keyof typeof WeightStatus];

interface WeightReading {
    status: WeightStatus;
    /** Only on `ok` (and on `negative` when the frame carries the number). */
    kg: number | null;
    /** Decimal with a dot, exactly as the frame gave it after the decimals rule ('1.250'). Never rounded. */
    kgText: string | null;
    /** The exact number the compat profile returns (golden). Diagnostics only, never business rule. */
    compatCode: number;
    /** Error class name the original parser let escape. */
    compatError?: string;
    /** Weight under the configured `minKg`. The app decides what to do. */
    belowMin?: boolean;
    /** Bytes of the interpreted frame. */
    raw: Uint8Array;
    /** At least one byte arrived. */
    alive: boolean;
    /** pt-BR text for the operator. */
    message: string;
    /** `Date.now()` of the reading. */
    at: number;
}

/** Stable error code. Compare errors by `error.code`, never `instanceof` (each entry point has its own copy). */
declare const ScaleErrorCode: {
    readonly INVALID_CONFIG: "INVALID_CONFIG";
    readonly PORT_NOT_FOUND: "PORT_NOT_FOUND";
    readonly PORT_BUSY: "PORT_BUSY";
    readonly PORT_INVALID: "PORT_INVALID";
    readonly PORT_CLOSED: "PORT_CLOSED";
    readonly DEPENDENCY_MISSING: "DEPENDENCY_MISSING";
    readonly DEPENDENCY_LOAD_FAILED: "DEPENDENCY_LOAD_FAILED";
    readonly NOT_SUPPORTED: "NOT_SUPPORTED";
    readonly CANCELLED: "CANCELLED";
};
type ScaleErrorCode = (typeof ScaleErrorCode)[keyof typeof ScaleErrorCode];

type ScaleMessageParams = Record<string, string | number>;
/** pt-BR text for the operator: short, says what to do, never a semicolon. */
declare const ScaleMessages: {
    readonly status: {
        ok: string;
        unstable: string;
        negative: string;
        overload: string;
        'not-ready': string;
        'no-response': string;
        invalid: string;
    };
    /** `ok` with 0 kg: the scale does not tell an empty plate from noise. */
    readonly emptyPlate: "Coloque o produto na balança.";
    readonly errors: {
        INVALID_CONFIG: string;
        PORT_NOT_FOUND: string;
        PORT_BUSY: string;
        PORT_INVALID: string;
        PORT_CLOSED: string;
        DEPENDENCY_MISSING: string;
        DEPENDENCY_LOAD_FAILED: string;
        NOT_SUPPORTED: string;
        CANCELLED: string;
    };
};
/** Replaces each `:name` with `params.name`. Unknown names stay as they are. */
declare function formatMessage(template: string, params?: ScaleMessageParams): string;

/** Root of every error thrown by the package. Only config and port problems throw, a failed reading never does. */
declare class ScaleException extends Error {
    name: string;
    readonly code: ScaleErrorCode;
    readonly params: ScaleMessageParams;
    constructor(code: ScaleErrorCode, params?: ScaleMessageParams, cause?: unknown);
}

declare class ScaleConfigException extends ScaleException {
    name: string;
    constructor(params?: ScaleMessageParams, cause?: unknown);
}

type ScalePortErrorCode = 'PORT_NOT_FOUND' | 'PORT_BUSY' | 'PORT_INVALID' | 'PORT_CLOSED';
declare class ScalePortException extends ScaleException {
    name: string;
    constructor(code: ScalePortErrorCode, params?: ScaleMessageParams, cause?: unknown);
}

declare class ScaleDependencyException extends ScaleException {
    name: string;
    /** `DEPENDENCY_LOAD_FAILED`: installed but did not load (native binary of another Node or Electron). */
    constructor(params?: ScaleMessageParams, cause?: unknown, code?: 'DEPENDENCY_MISSING' | 'DEPENDENCY_LOAD_FAILED');
}

declare class ScaleNotSupportedException extends ScaleException {
    name: string;
    constructor(params?: ScaleMessageParams, cause?: unknown);
}

declare class ScaleCancelledException extends ScaleException {
    name: string;
    constructor(params?: ScaleMessageParams, cause?: unknown);
}

/**
 * Every fix, with what it changes and the case that proves it (the docs table comes from here).
 * A new fix = a new entry here, in `BY_PROFILE` when a profile turns it on, and `fixes.has(id)` where it acts.
 */
declare const SCALE_FIX_INFO: {
    readonly 'FIX-01': {
        readonly summary: "Só lê quadro completo. Pedaço ou lixo dá `invalid`";
        readonly testCase: "golden 11 e 46, quadro pela metade";
    };
    readonly 'FIX-02': {
        readonly summary: "O intérprete nunca lança. O que escapava vira `invalid`";
        readonly testCase: "golden 15 (vale em todos os perfis)";
    };
    readonly 'FIX-03': {
        readonly summary: "Mantém o sinal: peso negativo vira `negative` com o kg";
        readonly testCase: "golden 05, 25, 29, 30, 32, 33, 34, 52";
    };
    readonly 'FIX-04': {
        readonly summary: "Preço por quilo acima de 9.999,99 é recusado (o quadro só tem 6 dígitos)";
        readonly testCase: "golden 13";
    };
    readonly 'FIX-05': {
        readonly summary: "Toledo, Magellan, 2090N e 9091: estado e casas lidos por quadro, checksum conferido";
        readonly testCase: "golden 08, 09, 16, 19, 24";
    };
    readonly 'FIX-06': {
        readonly summary: "Estados que eram lidos como peso: 2090 `x`, Precision com STX, Saturno `O`, Magna `I`, líquido do WT27R, contadora da Digitron UL";
        readonly testCase: "golden 14, 45, 51, 42, 23 e um quadro do WT27R com tara";
    };
    readonly 'FIX-07': {
        readonly summary: "Muller não perde o ponto. Libratek aceita espaço depois do sinal";
        readonly testCase: "golden 29 e 55";
    };
    readonly 'FIX-08': {
        readonly summary: "WT1000 e WT3000 ABS leem um quadro só. O WT3000 ABS lê `US` como instável";
        readonly testCase: "golden 34 e 35";
    };
    readonly 'FIX-09': {
        readonly summary: "O número aceita `.` e `,` em qualquer região";
        readonly testCase: "golden 41, 44, 51 e Magellan com vírgula";
    };
    readonly 'FIX-10': {
        readonly summary: "Marte recebe só o `D05`, sem o ENQ antes";
        readonly testCase: "pedido do golden 27";
    };
};
type ScaleFix = keyof typeof SCALE_FIX_INFO;
declare const SCALE_FIXES: readonly ScaleFix[];
/** Turns single fixes on (`true`) or off (`false`) over the profile. */
type ScaleFixOverrides = Partial<Record<ScaleFix, boolean>>;

/**
 * Text and number helpers that behave like the original Windows pt-BR runtime.
 * Strings hold one char per byte. Indexes are 1-based. A failed conversion returns `null`
 * where the original would throw, and the caller decides what that means.
 */
type DecimalSeparator = ',' | '.';
/** What a number may use as its decimal point. `'any'` takes `.` or `,` (no region dependency). */
type NumberSeparator = DecimalSeparator | 'any';

/** Where the weight is in the frame: 1-based `start` and a char count (not an end position). */
interface ScalePosition {
    start: number;
    length: number;
}

/** `compat` reads like the original component, `recommended` with the fixes on. */
type ScaleProfile = 'compat' | 'recommended';
/** What a parser got from one frame. `code` is the number the compat profile returns. */
interface Interpretation {
    code: number;
    /** Decimal with a dot, as the frame gave it. `null` when the code is a state, not a weight. */
    kgText: string | null;
    /** Error class name the original parser would let escape (`code` is then -9). */
    error?: string;
}
interface FrameSplit {
    frame: Uint8Array;
    rest: Uint8Array;
}
interface ProtocolOptions {
    /** Default `recommended`. The golden runs on `compat`. */
    profile?: ScaleProfile;
    /** Single fixes on or off over the profile (`{ 'FIX-05': false }`). */
    fixes?: ScaleFixOverrides;
    /** Where the weight is in the frame (generic parser). */
    position?: ScalePosition;
    /** `','` like the Windows pt-BR the golden ran on. `'.'` mimics an English Windows (not verified). */
    compatDecimalSeparator?: DecimalSeparator;
}
/** One instance per scale: models with sticky state (decimals) keep it here, never globally. */
declare abstract class ScaleProtocolBase {
    readonly info: Readonly<ScaleModelInfo>;
    position: ScalePosition;
    readonly decimalSeparator: NumberSeparator;
    /** Fixes on for this instance. A model asks `fixes.has('FIX-NN')`, never the profile. */
    readonly fixes: ReadonlySet<ScaleFix>;
    constructor(info: Readonly<ScaleModelInfo>, options?: ProtocolOptions);
    /** Bytes that ask for the weight. Empty for a scale that sends by itself. */
    request(): Uint8Array;
    /** Splits one frame from what arrived. Default: everything that arrived is the frame. */
    frame(buffer: Uint8Array): FrameSplit | null;
    /** Default parser: the weight at `position`. Models with their own format override it. */
    interpret(frame: Uint8Array): Interpretation;
    /** Bytes that send the price per kg to the scale display. */
    pricePerKgRequest(_price: number): Uint8Array;
    /** Byte that toggles the tare (the same turns it on and off). */
    tareRequest(): Uint8Array;
    zeroRequest(): Uint8Array;
    /** Byte that toggles the display (the same turns it on and off). */
    displayRequest(): Uint8Array;
    protected notSupported(feature: string): ScaleNotSupportedException;
}

/** Model name → a new parser instance (one per scale, state is not shared). */
declare function createProtocol(model: ScaleModel, options?: ProtocolOptions): ScaleProtocolBase;

interface ReadingOptions {
    /** Power of ten the weight is divided by (`1000` for a scale that sends grams). `compatCode` is never divided. */
    divisor?: number;
    /** Only marks `belowMin` on an `ok` reading, the app decides. */
    minKg?: number;
    /** Fixes of the protocol that read it. With FIX-03 a negative weight (it has `kgText`) is never taken for a state: -1 kg is not unstable. */
    fixes?: ReadonlySet<ScaleFix>;
}
/** Parser result + the bytes it read → the typed reading the app gets. */
declare function toReading(interpretation: Interpretation, raw: Uint8Array, alive: boolean, at?: number, options?: ReadingOptions): WeightReading;

/** Pure: takes what arrived and returns the first complete frame and what is left, or `null` to wait for more. */
type FrameReader = (buffer: Uint8Array) => FrameSplit | null;
declare const STX = 2;
declare const ETX = 3;
declare const CR = 13;
declare const LF = 10;
/** Frame = bytes `start` to `end` (exclusive), rest = what follows. `null` while `end` has not arrived. */
declare function cut(buffer: Uint8Array, start: number, end: number): FrameSplit | null;
/** `open` up to the next `close`, both included, plus `trailing` bytes after it (a checksum). Bytes before `open` are dropped. */
declare function delimited(open: number, close: number, trailing?: number): FrameReader;
/** Like `delimited`, but the frame is only what is between `open` and `close`. */
declare function between(open: number, close: number): FrameReader;
/** STX up to the next `terminator`, both included, plus `trailing` bytes after it (a checksum). Bytes before the STX are dropped. */
declare function stxUntil(terminator: number, trailing?: number): FrameReader;
/** STX up to the next ETX, both included. Bytes before the STX are dropped. */
declare const stxEtx: FrameReader;
/** STX up to the next CR, both included. Bytes before the STX are dropped. */
declare const stxCr: FrameReader;
/** STX up to the first ETX or CR, both included. Bytes before the STX are dropped. */
declare const stxEtxOrCr: FrameReader;
/** `count` lines, each up to its `terminator` (included). */
declare function lines(count: number, terminator: number): FrameReader;
/** One line: everything up to the first CR, CR included. */
declare const untilCr: FrameReader;
/** One line: everything up to the first LF, LF included (a CRLF line keeps both). */
declare const untilLf: FrameReader;
/** Drops the `byte`s at the start (the LF a CRLF line leaves behind) and reads with `reader`. */
declare function skipLeading(byte: number, reader: FrameReader): FrameReader;
/** `length` bytes starting at the STX. Bytes before the STX are dropped. */
declare function fixedLength(length: number): FrameReader;
/** Keeps reading with `reader` and returns the last complete frame. Its `rest` is the unfinished tail. */
declare function lastComplete(reader: FrameReader): FrameReader;

declare const FrameReaders_CR: typeof CR;
declare const FrameReaders_ETX: typeof ETX;
type FrameReaders_FrameReader = FrameReader;
declare const FrameReaders_LF: typeof LF;
declare const FrameReaders_STX: typeof STX;
declare const FrameReaders_between: typeof between;
declare const FrameReaders_cut: typeof cut;
declare const FrameReaders_delimited: typeof delimited;
declare const FrameReaders_fixedLength: typeof fixedLength;
declare const FrameReaders_lastComplete: typeof lastComplete;
declare const FrameReaders_lines: typeof lines;
declare const FrameReaders_skipLeading: typeof skipLeading;
declare const FrameReaders_stxCr: typeof stxCr;
declare const FrameReaders_stxEtx: typeof stxEtx;
declare const FrameReaders_stxEtxOrCr: typeof stxEtxOrCr;
declare const FrameReaders_stxUntil: typeof stxUntil;
declare const FrameReaders_untilCr: typeof untilCr;
declare const FrameReaders_untilLf: typeof untilLf;
declare namespace FrameReaders {
  export { FrameReaders_CR as CR, FrameReaders_ETX as ETX, FrameReaders_LF as LF, FrameReaders_STX as STX, FrameReaders_between as between, FrameReaders_cut as cut, FrameReaders_delimited as delimited, FrameReaders_fixedLength as fixedLength, FrameReaders_lastComplete as lastComplete, FrameReaders_lines as lines, FrameReaders_skipLeading as skipLeading, FrameReaders_stxCr as stxCr, FrameReaders_stxEtx as stxEtx, FrameReaders_stxEtxOrCr as stxEtxOrCr, FrameReaders_stxUntil as stxUntil, FrameReaders_untilCr as untilCr, FrameReaders_untilLf as untilLf };
  export type { FrameReaders_FrameReader as FrameReader };
}

/** A state the scale reports instead of (or along with) the weight. */
type SimulatorState = 'unstable' | 'negative' | 'overload' | 'not-ready';
/**
 * What the simulated scale does. `kg` is always 0 or more: a negative weight is `{ state: 'negative', kg }`.
 * In a state `kg` is the weight the frame carries, when the format has one (default 1.5).
 */
type SimulatorScenario = {
    kg: number;
} | {
    state: SimulatorState;
    kg?: number;
} | {
    partial: true;
    kg?: number;
} | {
    garbage: true;
} | {
    silent: true;
};
/** The inverse of the parser: what a scale of the model would send. Pure, no I/O. */
declare class ScaleResponder {
    readonly info: Readonly<ScaleModelInfo>;
    private readonly format;
    private constructor();
    static for(model: ScaleModel): ScaleResponder;
    /** States this model's format has. */
    get states(): SimulatorState[];
    /** The answer bytes. Empty = silence. A state the format lacks is `NOT_SUPPORTED`, a weight it cannot show is `INVALID_CONFIG`. */
    respond(scenario: SimulatorScenario): Uint8Array;
    private weight;
}

interface ProbeOptions {
    /** The profile the session will use. Default `recommended`, like the session. */
    profile?: ScaleProfile;
}
interface ProbeMatch {
    model: ScaleModel;
    reading: WeightReading;
}
/**
 * Which models read `raw` (an answer copied from the port) as `ok`. Sends nothing to the scale.
 * Models that found a weight come first: the ones that read 0 also read 0 from almost anything.
 */
declare function probeModels(raw: Uint8Array, options?: ProbeOptions): ProbeMatch[];

/** Byte pipe to one scale. Serial, TCP, memory or anything the app brings in `bridge.transport`. */
interface ScaleTransport {
    /** Normalized port name. Key of the port queue: two sessions on the same id never read at the same time. */
    readonly id: string;
    /** `false` before `open()`, after `close()` and when the port drops by itself (cable pulled). */
    readonly isOpen: boolean;
    /** Opens the port. Throws a port or dependency error. */
    open(): Promise<void>;
    write(bytes: Uint8Array): Promise<void>;
    /** Every chunk that arrives, as it arrives. Returns the unsubscribe. */
    onData(listener: (bytes: Uint8Array) => void): () => void;
    /** Drops what is waiting in the port buffers. */
    flush(): Promise<void>;
    /** Closes the port. Closing a closed port does nothing. */
    close(): Promise<void>;
}

type ScalePortKind = 'serial' | 'tcp' | 'sim';
interface ResolvedPort {
    kind: ScalePortKind;
    /** What the transport opens: the serial path, `host:port` or the simulated model (a known model name). */
    path: string;
    /** Normalized name, the port queue key (`\\.\com3` and `COM3` are the same port). */
    id: string;
    host?: string;
    tcpPort?: number;
}
/** Port text → transport kind. Pure, no I/O. Unknown text = `PORT_INVALID`. */
declare const PortResolver: {
    resolve(input: string): ResolvedPort;
};

type ScaleHandshake = 'none' | 'xon-xoff' | 'rts-cts' | 'dtr-dsr';
interface SerialSettings {
    baudRate: number;
    dataBits: 7 | 8;
    parity: 'none' | 'even' | 'odd' | 'mark' | 'space';
    stopBits: 1 | 1.5 | 2;
    handshake: ScaleHandshake;
}
/** Serial port through `serialport` (loaded on open, or injected in `deps.serialport`). */
declare class SerialTransport implements ScaleTransport {
    readonly id: string;
    private readonly path;
    private readonly settings;
    private readonly injected?;
    private port;
    private readonly listeners;
    constructor(id: string, path: string, settings: Readonly<SerialSettings>, injected?: unknown | undefined);
    get isOpen(): boolean;
    open(): Promise<void>;
    write(bytes: Uint8Array): Promise<void>;
    onData(listener: (bytes: Uint8Array) => void): () => void;
    flush(): Promise<void>;
    close(): Promise<void>;
    private openPort;
    private openError;
}

type ScaleLogLevel = 'debug' | 'info' | 'warn' | 'error';
type ScaleLogger = (level: ScaleLogLevel, msg: string, data?: Record<string, unknown>) => void;
interface ScaleTimeouts {
    /** Time for one reading, from the request to the complete frame. */
    readMs: number;
    /** Time to connect a TCP scale. */
    connectMs: number;
}
/** What the app passes to `ScaleLib.make`. Only `model` and `port` (or `transport`) are required. */
interface ScaleBridge {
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
    deps?: {
        serialport?: unknown;
    };
}
/** The bridge checked and with every default filled. */
interface ScaleConfig {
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
    deps: {
        serialport?: unknown;
    };
}
/** Checks the bridge and fills the model defaults. Every problem goes in one `INVALID_CONFIG`. */
declare function parseBridge(bridge: ScaleBridge): ScaleConfig;

interface SimulatorOptions {
    /** Default: a stable 1 kg. */
    scenario?: SimulatorScenario;
    /** Pieces each answer arrives in. Default 1. */
    split?: number;
    /** Wait before answering. Default 0. */
    delayMs?: number;
    id?: string;
}
/** A scale of `model` in memory: answers its request with the `ScaleResponder`. A continuous model sends by itself while open. */
declare class SimulatorTransport implements ScaleTransport {
    readonly model: ScaleModel;
    readonly id: string;
    split: number;
    delayMs: number;
    private scenario;
    private readonly responder;
    private connected;
    /** Bumped on close: an answer still on its way from before is dropped. */
    private generation;
    private continuousTimer;
    private readonly listeners;
    constructor(model: ScaleModel, options?: SimulatorOptions);
    get isOpen(): boolean;
    /** Takes effect on the next answer. A state the model lacks throws here, not at the reading. */
    setScenario(scenario: SimulatorScenario): void;
    open(): Promise<void>;
    write(bytes: Uint8Array): Promise<void>;
    onData(listener: (bytes: Uint8Array) => void): () => void;
    flush(): Promise<void>;
    close(): Promise<void>;
    private isPriceRequest;
    /** After `delayMs`, in `split` pieces, each one in its own tick like a real port. */
    private answer;
}

interface ScaleSessionStatus {
    open: boolean;
    /** The last reading got at least one byte. */
    alive: boolean;
    lastReadingAt: number | null;
    port: string;
    model: ScaleModel;
}
interface ScaleReadOptions {
    signal?: AbortSignal;
}
interface ScaleStableOptions extends ScaleReadOptions {
    /** Equal `ok` readings in a row (same `kgText`). `1` = the first stable one. Default 2. */
    samples?: number;
    /** Total time. When it runs out the last reading comes back. Default 8000. */
    timeoutMs?: number;
}
interface ScaleWatchOptions {
    /** Pause between requests of an on-demand scale. A continuous scale is only listened to. Default 300. */
    intervalMs?: number;
}
/** One scale on one port. Opens only on `open()` or on the first reading, one reading at a time per port. */
declare class ScaleSession {
    private readonly config;
    private readonly transport;
    private readonly protocol;
    /** Waits for a complete frame only when the model says where it ends. */
    private readonly knowsFrameEnd;
    private buffer;
    private lastByteAt;
    private onBytes;
    private opening;
    private lastReading;
    private stopListening;
    /** What `close()` cancels: reads, `readStable` and monitors running on this session. */
    private readonly cancelOnClose;
    constructor(config: ScaleConfig, transport: ScaleTransport);
    /** The simulated scale behind a `SIM:<model>` port (or a `SimulatorTransport` in `bridge.transport`), to change its scenario. `null` otherwise. */
    get simulator(): SimulatorTransport | null;
    /** Opens the port and drops what was waiting in it. Calling it again with the port open does nothing. */
    open(): Promise<void>;
    /** One request, one frame. A failed reading comes back as `no-response` or `invalid`, never as an error. */
    read(options?: ScaleReadOptions): Promise<WeightReading>;
    /** Reads until the weight settles (see `StablePolicy`), the time runs out or `signal` aborts (`CANCELLED`). */
    readStable(options?: ScaleStableOptions): Promise<WeightReading>;
    /**
     * Calls `onReading` with every reading until the returned `stop()` or `close()`. Each reading waits its turn in the port queue.
     * A port error or a callback that throws is logged and the monitor goes on.
     */
    watch(onReading: (reading: WeightReading) => void, options?: ScaleWatchOptions): () => void;
    /** Shows the price on the scale display (Toledo and Ramuza). `true` only when the answer is exactly ACK in time. */
    sendPricePerKg(price: number, options?: ScaleReadOptions): Promise<boolean>;
    /** Toggles the tare (Self-Checkout). No purge and no answer read. */
    tare(): Promise<void>;
    /** Zeroes the scale (Self-Checkout). No purge and no answer read. */
    zero(): Promise<void>;
    /** Toggles the display (Self-Checkout). No purge and no answer read. */
    display(): Promise<void>;
    /** Closes the port and cancels (`CANCELLED`) what is running on this session, monitors included. */
    close(): Promise<void>;
    status(): ScaleSessionStatus;
    private openNow;
    private readNow;
    /** Runs `run` with a signal that aborts on `signal` or on `close()`. */
    private untilClose;
    private sendCommand;
    private write;
    private purge;
    private receive;
    /** Waits until the frame (or the N lines) is complete or `readMs` runs out. */
    private collect;
    /**
     * Resolves when `ready` says so or `readMs` (counted after `delayMs`) runs out. `idle` also checks again
     * `IDLE_GAP_MS` after the last byte, for answers with no known end.
     */
    private waitBytes;
    private takeFrames;
    private finish;
    private interpretLines;
    private takeBuffer;
    private notify;
    private log;
}

/** One serial port for the port select. Fields the system does not know come as `undefined`. */
interface ScalePortInfo {
    path: string;
    manufacturer?: string;
    vendorId?: string;
    productId?: string;
    /** Windows name, like `USB-SERIAL CH340 (COM3)`. */
    friendlyName?: string;
}
/** Entry point of the Node side. `make` checks the config and never opens the port. */
declare const ScaleLib: {
    make(bridge: ScaleBridge): ScaleSession;
    /** Every model in ordinal order, for a select. */
    models(): readonly Readonly<ScaleModelInfo>[];
    /** Serial ports the system sees. Never opens one: opening would take the port from another program. */
    listPorts(options?: {
        deps?: {
            serialport?: unknown;
        };
    }): Promise<ScalePortInfo[]>;
};

/** Scale on the network (`TCP:host:port`). The connection stays up between readings. */
declare class TcpTransport implements ScaleTransport {
    readonly id: string;
    private readonly host;
    private readonly tcpPort;
    private readonly connectMs;
    private socket;
    private readonly listeners;
    constructor(id: string, host: string, tcpPort: number, connectMs: number);
    get isOpen(): boolean;
    open(): Promise<void>;
    write(bytes: Uint8Array): Promise<void>;
    onData(listener: (bytes: Uint8Array) => void): () => void;
    /** TCP has no buffer to drop here, the session clears what it already got. */
    flush(): Promise<void>;
    close(): Promise<void>;
}

/** What the scale answers to one request: bytes, bytes in chunks, or `null` for silence. */
type MemoryAnswer = Uint8Array | readonly Uint8Array[] | null;
/** Scripted scale in memory: one answer per write, in order. Records every write. For tests and for the app. */
declare class MemoryTransport implements ScaleTransport {
    readonly id: string;
    readonly written: Uint8Array[];
    openCount: number;
    private connected;
    private readonly answers;
    private readonly listeners;
    constructor(answers?: readonly MemoryAnswer[], id?: string);
    get isOpen(): boolean;
    open(): Promise<void>;
    write(bytes: Uint8Array): Promise<void>;
    onData(listener: (bytes: Uint8Array) => void): () => void;
    flush(): Promise<void>;
    close(): Promise<void>;
    /** Bytes the scale sends now (a continuous scale, or noise). Ignored while closed. */
    push(bytes: Uint8Array): void;
    /** The port drops by itself, like a pulled cable. */
    drop(): void;
}

export { FrameReaders, MemoryTransport, PortResolver, SCALE_FIXES, ScaleCancelledException, ScaleConfigException, ScaleDependencyException, ScaleErrorCode, ScaleException, ScaleLib, ScaleMessages, ScaleModel, ScaleModels, ScaleNotSupportedException, ScalePortException, ScaleProtocolBase, ScaleResponder, ScaleSession, SerialTransport, SimulatorTransport, TcpTransport, WeightStatus, createProtocol, formatMessage, fromCompatName, fromOrdinal, listModels, parseBridge, probeModels, toReading };
export type { FrameSplit, Interpretation, MemoryAnswer, ProbeMatch, ProbeOptions, ProtocolOptions, ReadingOptions, ResolvedPort, ScaleBridge, ScaleConfig, ScaleFeatures, ScaleFix, ScaleFixOverrides, ScaleHandshake, ScaleLogLevel, ScaleLogger, ScaleMessageParams, ScaleModelInfo, ScalePortErrorCode, ScalePortInfo, ScalePortKind, ScalePosition, ScaleProfile, ScaleReadMode, ScaleReadOptions, ScaleSerialDefaults, ScaleSessionStatus, ScaleStableOptions, ScaleTimeouts, ScaleTransport, ScaleWatchOptions, SerialSettings, SimulatorOptions, SimulatorScenario, SimulatorState, WeightReading };
