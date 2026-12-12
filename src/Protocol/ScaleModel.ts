/** Stable model name. This is the value apps store, never the ordinal. */
export const ScaleModel = {
  NONE: 'none',
  FILIZOLA: 'filizola',
  TOLEDO: 'toledo',
  TOLEDO_2090: 'toledo-2090',
  TOLEDO_2180: 'toledo-2180',
  URANO: 'urano',
  LUCASTEC: 'lucastec',
  MAGNA: 'magna',
  DIGITRON: 'digitron',
  MAGELLAN: 'magellan',
  URANO_POP: 'urano-pop',
  LIDER: 'lider',
  RINNERT: 'rinnert',
  MULLER: 'muller',
  SATURNO: 'saturno',
  AFTS: 'afts',
  GENERIC: 'generic',
  LIBRATEK: 'libratek',
  MICHELETTI: 'micheletti',
  ALFA: 'alfa',
  TOLEDO_9091: 'toledo-9091',
  WEIGHTECH_WT1000: 'weightech-wt1000',
  MAREL_CG62XL: 'marel-cg62xl',
  WEIGHTECH_WT3000_ABS: 'weightech-wt3000-abs',
  TOLEDO_2090N: 'toledo-2090n',
  TOLEDO_BCS21: 'toledo-bcs21',
  PRECISION: 'precision',
  DIGITRON_UL: 'digitron-ul',
  LIBRATEK_WT3000IR: 'libratek-wt3000ir',
  TOLEDO_TI420: 'toledo-ti420',
  WEIGHTECH_WT27R_ETH: 'weightech-wt27r-eth',
  CAPITAL: 'capital',
  MARTE: 'marte',
  LENKE_LK2500: 'lenke-lk2500',
  WEIGH_TRU_TEST: 'weigh-tru-test',
  URANO_UDC: 'urano-udc',
  SICILIANO: 'siciliano',
  TRENTIN: 'trentin',
  WEIGHTECH_WT3000IR_ABS: 'weightech-wt3000ir-abs',
  RAMUZA: 'ramuza',
} as const;

export type ScaleModel = (typeof ScaleModel)[keyof typeof ScaleModel];

/**
 * How the model reads: one answer, a loop (done by `readStable`, not by `read`) or N lines per reading.
 */
export type ScaleReadMode = 'single' | 'retry-unstable' | 'retry-until-positive' | `lines:${number}`;

export interface ScaleSerialDefaults {
  baudRate: number;
  dataBits: 7 | 8;
  parity: 'none' | 'even' | 'odd';
  stopBits: 1 | 2;
  flowControl: 'none' | 'xon-xoff';
}

export interface ScaleFeatures {
  pricePerKg: boolean;
  tare: boolean;
  zero: boolean;
  display: boolean;
}

export interface ScaleModelInfo {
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

const ENQ = [0x05] as const;
const NO_REQUEST = [] as const;
const SERIAL_9600: ScaleSerialDefaults = { baudRate: 9600, dataBits: 8, parity: 'none', stopBits: 1, flowControl: 'none' };
const NO_FEATURES: ScaleFeatures = { pricePerKg: false, tare: false, zero: false, display: false };
const SELF_CHECKOUT: ScaleFeatures = { pricePerKg: true, tare: true, zero: true, display: true };

interface Extra {
  serial?: Partial<ScaleSerialDefaults>;
  features?: ScaleFeatures;
  purge?: false;
  waitAfterRequestMs?: number;
  serialOnly?: true;
}

function define(
  model: ScaleModel,
  ordinal: number,
  compatName: string,
  compatLabel: string,
  label: string,
  request: readonly number[],
  reads: ScaleReadMode,
  extra: Extra = {},
): Readonly<ScaleModelInfo> {
  return Object.freeze({
    model,
    ordinal,
    compatName,
    compatLabel,
    label,
    request: Object.freeze([...request]),
    continuous: request.length === 0,
    serialDefaults: Object.freeze({ ...SERIAL_9600, ...extra.serial }),
    features: Object.freeze({ ...(extra.features ?? NO_FEATURES) }),
    reads,
    purge: extra.purge ?? true,
    waitAfterRequestMs: extra.waitAfterRequestMs ?? 0,
    serialOnly: extra.serialOnly ?? false,
  });
}

const M = ScaleModel;

/** Registry in ordinal order. */
const LIST: readonly Readonly<ScaleModelInfo>[] = Object.freeze([
  define(M.NONE, 0, 'balNenhum', 'Generica', 'Nenhuma (genérica)', ENQ, 'retry-unstable'),
  define(M.FILIZOLA, 1, 'balFilizola', 'Filizola', 'Filizola', ENQ, 'retry-unstable', { serial: { baudRate: 2400 } }),
  define(M.TOLEDO, 2, 'balToledo', 'Toledo', 'Toledo (Prix, 9098, Self-Checkout)', ENQ, 'single', { features: SELF_CHECKOUT }),
  define(M.TOLEDO_2090, 3, 'balToledo2090', 'Toledo 2090', 'Toledo 2090', ENQ, 'single', { purge: false }),
  define(M.TOLEDO_2180, 4, 'balToledo2180', 'Toledo 2180', 'Toledo 2180', ENQ, 'lines:5'),
  define(M.URANO, 5, 'balUrano', 'Urano', 'Urano', ENQ, 'retry-unstable'),
  define(M.LUCASTEC, 6, 'balLucasTec', 'LucasTec', 'LucasTec', ENQ, 'lines:4'),
  define(M.MAGNA, 7, 'balMagna', 'Magna', 'Magna', [0x50], 'single'),
  define(M.DIGITRON, 8, 'balDigitron', 'Digitron', 'Digitron', ENQ, 'single'),
  define(M.MAGELLAN, 9, 'balMagellan', 'Magellan', 'Magellan (scanner com balança)', [0x57], 'single'),
  define(M.URANO_POP, 10, 'balUranoPOP', 'Urano', 'Urano POP', ENQ, 'single', { waitAfterRequestMs: 600 }),
  define(M.LIDER, 11, 'balLider', 'Lider', 'Líder LD2052', NO_REQUEST, 'retry-unstable', { serial: { baudRate: 2400 } }),
  define(M.RINNERT, 12, 'balRinnert', 'Rinnert', 'Rinnert', ENQ, 'retry-unstable'),
  define(M.MULLER, 13, 'balMuller', 'Muller', 'Muller', ENQ, 'retry-unstable'),
  define(M.SATURNO, 14, 'balSaturno', 'Saturno', 'Saturno', ENQ, 'single'),
  define(M.AFTS, 15, 'balAFTS', 'AFTS', 'AFTS', ENQ, 'single'),
  define(M.GENERIC, 16, 'balGenerica', 'Generica', 'Genérica', ENQ, 'retry-unstable'),
  define(M.LIBRATEK, 17, 'balLibratek', 'Libratek', 'Libratek', NO_REQUEST, 'retry-until-positive'),
  define(M.MICHELETTI, 18, 'balMicheletti', 'Micheletti', 'Micheletti', ENQ, 'single'),
  define(M.ALFA, 19, 'balAlfa', 'Alfa', 'Alfa', ENQ, 'single'),
  define(M.TOLEDO_9091, 20, 'balToledo9091_8530_8540', 'Toledo 9091 8530 8540', 'Toledo 9091, 8530, 8540', ENQ, 'single'),
  define(M.WEIGHTECH_WT1000, 21, 'balWeightechWT1000', 'Weightech WT1000', 'Weightech WT1000', ENQ, 'retry-unstable'),
  define(M.MAREL_CG62XL, 22, 'balMarelCG62XL', 'Marel', 'Marel CG62XL', ENQ, 'retry-unstable'),
  define(M.WEIGHTECH_WT3000_ABS, 23, 'balWeightechWT3000_ABS', 'Weightech WT3000_ABS', 'Weightech WT3000 ABS', ENQ, 'retry-unstable'),
  define(M.TOLEDO_2090N, 24, 'balToledo2090N', 'Toledo 2090N', 'Toledo 2090N', ENQ, 'single'),
  define(M.TOLEDO_BCS21, 25, 'balToledoBCS21', 'Toledo BCS21', 'Toledo BCS21', ENQ, 'single'),
  define(M.PRECISION, 26, 'balPrecision', 'Precision', 'Precision', NO_REQUEST, 'single', { serial: { baudRate: 1200 } }),
  define(M.DIGITRON_UL, 27, 'balDigitron_UL', 'Digitron_UL', 'Digitron UL', ENQ, 'single'),
  define(M.LIBRATEK_WT3000IR, 28, 'balLibratekWT3000IR', 'Libratek WT3000IR', 'Libratek WT3000IR', ENQ, 'single'),
  define(M.TOLEDO_TI420, 29, 'balToledoTi420', 'Toledo Ti420', 'Toledo Ti420', ENQ, 'lines:5'),
  define(M.WEIGHTECH_WT27R_ETH, 30, 'balWeightechWT27R_ETH', 'WeightechWT27R_ETH', 'Weightech WT27R (rede)', ENQ, 'single'),
  define(M.CAPITAL, 31, 'balCapital', 'Capital', 'Capital', ENQ, 'single'),
  define(M.MARTE, 32, 'balMarte', 'Marte', 'Marte', [0x05, 0x44, 0x30, 0x35], 'single'),
  define(M.LENKE_LK2500, 33, 'balLenkeLK2500', 'Lenke LK2500', 'Lenke LK2500', NO_REQUEST, 'single', { serial: { flowControl: 'xon-xoff' } }),
  define(M.WEIGH_TRU_TEST, 34, 'balWeighTRUTest', 'Weigh TRU-Test', 'Weigh TRU-Test', [0x7b, 0x52, 0x57, 0x7d], 'retry-unstable'),
  define(M.URANO_UDC, 35, 'balUranoUDC', 'UranoUDC', 'Urano UDC', [0x04], 'retry-unstable'),
  define(M.SICILIANO, 36, 'balSiciliano', 'Siciliano', 'Siciliano', ENQ, 'single'),
  define(M.TRENTIN, 37, 'balTrentin', 'Trentin', 'Trentin', ENQ, 'single', { serialOnly: true }),
  define(M.WEIGHTECH_WT3000IR_ABS, 38, 'balWeightechWT3000IR_ABS', 'Weightech WT3000IR_ABS', 'Weightech WT3000IR ABS', ENQ, 'single'),
  define(M.RAMUZA, 39, 'balRamuza', 'Ramuza', 'Ramuza (Self-Checkout)', ENQ, 'single', { features: SELF_CHECKOUT }),
]);

/** Registry by stable name. */
export const ScaleModels = Object.freeze(Object.fromEntries(LIST.map((info) => [info.model, info]))) as Readonly<
  Record<ScaleModel, Readonly<ScaleModelInfo>>
>;

const BY_COMPAT_NAME = new Map(LIST.map((info) => [info.compatName, info.model]));

/** `'balToledo'` → `'toledo'`. Unknown name → `undefined`. */
export function fromCompatName(compatName: string): ScaleModel | undefined {
  return BY_COMPAT_NAME.get(compatName);
}

/** `2` → `'toledo'`. Unknown ordinal → `undefined`. */
export function fromOrdinal(ordinal: number): ScaleModel | undefined {
  return LIST[ordinal]?.model;
}

/** Every model in ordinal order, for a select. */
export function listModels(): readonly Readonly<ScaleModelInfo>[] {
  return LIST;
}
