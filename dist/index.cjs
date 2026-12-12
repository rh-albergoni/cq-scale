"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/index.ts
var src_exports = {};
__export(src_exports, {
  FrameReaders: () => FrameReaders_exports,
  MemoryTransport: () => MemoryTransport,
  PortResolver: () => PortResolver,
  SCALE_FIXES: () => SCALE_FIXES,
  ScaleCancelledException: () => ScaleCancelledException,
  ScaleConfigException: () => ScaleConfigException,
  ScaleDependencyException: () => ScaleDependencyException,
  ScaleErrorCode: () => ScaleErrorCode,
  ScaleException: () => ScaleException,
  ScaleLib: () => ScaleLib,
  ScaleMessages: () => ScaleMessages,
  ScaleModel: () => ScaleModel,
  ScaleModels: () => ScaleModels,
  ScaleNotSupportedException: () => ScaleNotSupportedException,
  ScalePortException: () => ScalePortException,
  ScaleProtocolBase: () => ScaleProtocolBase,
  ScaleResponder: () => ScaleResponder,
  ScaleSession: () => ScaleSession,
  SerialTransport: () => SerialTransport,
  SimulatorTransport: () => SimulatorTransport,
  TcpTransport: () => TcpTransport,
  WeightStatus: () => WeightStatus,
  createProtocol: () => createProtocol,
  formatMessage: () => formatMessage,
  fromCompatName: () => fromCompatName,
  fromOrdinal: () => fromOrdinal,
  listModels: () => listModels,
  parseBridge: () => parseBridge,
  probeModels: () => probeModels,
  toReading: () => toReading
});
module.exports = __toCommonJS(src_exports);

// src/Protocol/ScaleModel.ts
var ScaleModel = {
  NONE: "none",
  FILIZOLA: "filizola",
  TOLEDO: "toledo",
  TOLEDO_2090: "toledo-2090",
  TOLEDO_2180: "toledo-2180",
  URANO: "urano",
  LUCASTEC: "lucastec",
  MAGNA: "magna",
  DIGITRON: "digitron",
  MAGELLAN: "magellan",
  URANO_POP: "urano-pop",
  LIDER: "lider",
  RINNERT: "rinnert",
  MULLER: "muller",
  SATURNO: "saturno",
  AFTS: "afts",
  GENERIC: "generic",
  LIBRATEK: "libratek",
  MICHELETTI: "micheletti",
  ALFA: "alfa",
  TOLEDO_9091: "toledo-9091",
  WEIGHTECH_WT1000: "weightech-wt1000",
  MAREL_CG62XL: "marel-cg62xl",
  WEIGHTECH_WT3000_ABS: "weightech-wt3000-abs",
  TOLEDO_2090N: "toledo-2090n",
  TOLEDO_BCS21: "toledo-bcs21",
  PRECISION: "precision",
  DIGITRON_UL: "digitron-ul",
  LIBRATEK_WT3000IR: "libratek-wt3000ir",
  TOLEDO_TI420: "toledo-ti420",
  WEIGHTECH_WT27R_ETH: "weightech-wt27r-eth",
  CAPITAL: "capital",
  MARTE: "marte",
  LENKE_LK2500: "lenke-lk2500",
  WEIGH_TRU_TEST: "weigh-tru-test",
  URANO_UDC: "urano-udc",
  SICILIANO: "siciliano",
  TRENTIN: "trentin",
  WEIGHTECH_WT3000IR_ABS: "weightech-wt3000ir-abs",
  RAMUZA: "ramuza"
};
var ENQ = [5];
var NO_REQUEST = [];
var SERIAL_9600 = { baudRate: 9600, dataBits: 8, parity: "none", stopBits: 1, flowControl: "none" };
var NO_FEATURES = { pricePerKg: false, tare: false, zero: false, display: false };
var SELF_CHECKOUT = { pricePerKg: true, tare: true, zero: true, display: true };
function define(model, ordinal, compatName, compatLabel, label, request, reads, extra = {}) {
  return Object.freeze({
    model,
    ordinal,
    compatName,
    compatLabel,
    label,
    request: Object.freeze([...request]),
    continuous: request.length === 0,
    serialDefaults: Object.freeze({ ...SERIAL_9600, ...extra.serial }),
    features: Object.freeze({ ...extra.features ?? NO_FEATURES }),
    reads,
    purge: extra.purge ?? true,
    waitAfterRequestMs: extra.waitAfterRequestMs ?? 0,
    serialOnly: extra.serialOnly ?? false
  });
}
var M = ScaleModel;
var LIST = Object.freeze([
  define(M.NONE, 0, "balNenhum", "Generica", "Nenhuma (gen\xE9rica)", ENQ, "retry-unstable"),
  define(M.FILIZOLA, 1, "balFilizola", "Filizola", "Filizola", ENQ, "retry-unstable", { serial: { baudRate: 2400 } }),
  define(M.TOLEDO, 2, "balToledo", "Toledo", "Toledo (Prix, 9098, Self-Checkout)", ENQ, "single", { features: SELF_CHECKOUT }),
  define(M.TOLEDO_2090, 3, "balToledo2090", "Toledo 2090", "Toledo 2090", ENQ, "single", { purge: false }),
  define(M.TOLEDO_2180, 4, "balToledo2180", "Toledo 2180", "Toledo 2180", ENQ, "lines:5"),
  define(M.URANO, 5, "balUrano", "Urano", "Urano", ENQ, "retry-unstable"),
  define(M.LUCASTEC, 6, "balLucasTec", "LucasTec", "LucasTec", ENQ, "lines:4"),
  define(M.MAGNA, 7, "balMagna", "Magna", "Magna", [80], "single"),
  define(M.DIGITRON, 8, "balDigitron", "Digitron", "Digitron", ENQ, "single"),
  define(M.MAGELLAN, 9, "balMagellan", "Magellan", "Magellan (scanner com balan\xE7a)", [87], "single"),
  define(M.URANO_POP, 10, "balUranoPOP", "Urano", "Urano POP", ENQ, "single", { waitAfterRequestMs: 600 }),
  define(M.LIDER, 11, "balLider", "Lider", "L\xEDder LD2052", NO_REQUEST, "retry-unstable", { serial: { baudRate: 2400 } }),
  define(M.RINNERT, 12, "balRinnert", "Rinnert", "Rinnert", ENQ, "retry-unstable"),
  define(M.MULLER, 13, "balMuller", "Muller", "Muller", ENQ, "retry-unstable"),
  define(M.SATURNO, 14, "balSaturno", "Saturno", "Saturno", ENQ, "single"),
  define(M.AFTS, 15, "balAFTS", "AFTS", "AFTS", ENQ, "single"),
  define(M.GENERIC, 16, "balGenerica", "Generica", "Gen\xE9rica", ENQ, "retry-unstable"),
  define(M.LIBRATEK, 17, "balLibratek", "Libratek", "Libratek", NO_REQUEST, "retry-until-positive"),
  define(M.MICHELETTI, 18, "balMicheletti", "Micheletti", "Micheletti", ENQ, "single"),
  define(M.ALFA, 19, "balAlfa", "Alfa", "Alfa", ENQ, "single"),
  define(M.TOLEDO_9091, 20, "balToledo9091_8530_8540", "Toledo 9091 8530 8540", "Toledo 9091, 8530, 8540", ENQ, "single"),
  define(M.WEIGHTECH_WT1000, 21, "balWeightechWT1000", "Weightech WT1000", "Weightech WT1000", ENQ, "retry-unstable"),
  define(M.MAREL_CG62XL, 22, "balMarelCG62XL", "Marel", "Marel CG62XL", ENQ, "retry-unstable"),
  define(M.WEIGHTECH_WT3000_ABS, 23, "balWeightechWT3000_ABS", "Weightech WT3000_ABS", "Weightech WT3000 ABS", ENQ, "retry-unstable"),
  define(M.TOLEDO_2090N, 24, "balToledo2090N", "Toledo 2090N", "Toledo 2090N", ENQ, "single"),
  define(M.TOLEDO_BCS21, 25, "balToledoBCS21", "Toledo BCS21", "Toledo BCS21", ENQ, "single"),
  define(M.PRECISION, 26, "balPrecision", "Precision", "Precision", NO_REQUEST, "single", { serial: { baudRate: 1200 } }),
  define(M.DIGITRON_UL, 27, "balDigitron_UL", "Digitron_UL", "Digitron UL", ENQ, "single"),
  define(M.LIBRATEK_WT3000IR, 28, "balLibratekWT3000IR", "Libratek WT3000IR", "Libratek WT3000IR", ENQ, "single"),
  define(M.TOLEDO_TI420, 29, "balToledoTi420", "Toledo Ti420", "Toledo Ti420", ENQ, "lines:5"),
  define(M.WEIGHTECH_WT27R_ETH, 30, "balWeightechWT27R_ETH", "WeightechWT27R_ETH", "Weightech WT27R (rede)", ENQ, "single"),
  define(M.CAPITAL, 31, "balCapital", "Capital", "Capital", ENQ, "single"),
  define(M.MARTE, 32, "balMarte", "Marte", "Marte", [5, 68, 48, 53], "single"),
  define(M.LENKE_LK2500, 33, "balLenkeLK2500", "Lenke LK2500", "Lenke LK2500", NO_REQUEST, "single", { serial: { flowControl: "xon-xoff" } }),
  define(M.WEIGH_TRU_TEST, 34, "balWeighTRUTest", "Weigh TRU-Test", "Weigh TRU-Test", [123, 82, 87, 125], "retry-unstable"),
  define(M.URANO_UDC, 35, "balUranoUDC", "UranoUDC", "Urano UDC", [4], "retry-unstable"),
  define(M.SICILIANO, 36, "balSiciliano", "Siciliano", "Siciliano", ENQ, "single"),
  define(M.TRENTIN, 37, "balTrentin", "Trentin", "Trentin", ENQ, "single", { serialOnly: true }),
  define(M.WEIGHTECH_WT3000IR_ABS, 38, "balWeightechWT3000IR_ABS", "Weightech WT3000IR_ABS", "Weightech WT3000IR ABS", ENQ, "single"),
  define(M.RAMUZA, 39, "balRamuza", "Ramuza", "Ramuza (Self-Checkout)", ENQ, "single", { features: SELF_CHECKOUT })
]);
var ScaleModels = Object.freeze(Object.fromEntries(LIST.map((info) => [info.model, info])));
var BY_COMPAT_NAME = new Map(LIST.map((info) => [info.compatName, info.model]));
function fromCompatName(compatName) {
  return BY_COMPAT_NAME.get(compatName);
}
function fromOrdinal(ordinal) {
  return LIST[ordinal]?.model;
}
function listModels() {
  return LIST;
}

// src/Protocol/WeightStatus.ts
var WeightStatus = {
  /** Valid weight, 0 included (empty plate). */
  OK: "ok",
  UNSTABLE: "unstable",
  NEGATIVE: "negative",
  OVERLOAD: "overload",
  /** Zero capture or calibration error. */
  NOT_READY: "not-ready",
  /** Nothing arrived in time. */
  NO_RESPONSE: "no-response",
  /** Bytes arrived but they are not a frame of the model. */
  INVALID: "invalid"
};

// src/Protocol/ScaleErrorCode.ts
var ScaleErrorCode = {
  INVALID_CONFIG: "INVALID_CONFIG",
  PORT_NOT_FOUND: "PORT_NOT_FOUND",
  PORT_BUSY: "PORT_BUSY",
  PORT_INVALID: "PORT_INVALID",
  PORT_CLOSED: "PORT_CLOSED",
  DEPENDENCY_MISSING: "DEPENDENCY_MISSING",
  DEPENDENCY_LOAD_FAILED: "DEPENDENCY_LOAD_FAILED",
  NOT_SUPPORTED: "NOT_SUPPORTED",
  CANCELLED: "CANCELLED"
};

// src/Protocol/ScaleMessages.ts
var ScaleMessages = {
  status: {
    "ok": "Peso lido.",
    "unstable": "Balan\xE7a inst\xE1vel. Espere o peso parar.",
    "negative": "Peso negativo. Zere a balan\xE7a.",
    "overload": "Peso acima do limite da balan\xE7a.",
    "not-ready": "Balan\xE7a ainda n\xE3o est\xE1 pronta. Espere alguns segundos.",
    "no-response": "A balan\xE7a n\xE3o respondeu. Confira o cabo, a porta e se ela est\xE1 ligada.",
    "invalid": "Resposta da balan\xE7a n\xE3o reconhecida. Confira o modelo e a velocidade da porta."
  },
  /** `ok` with 0 kg: the scale does not tell an empty plate from noise. */
  emptyPlate: "Coloque o produto na balan\xE7a.",
  errors: {
    INVALID_CONFIG: "Configura\xE7\xE3o da balan\xE7a inv\xE1lida. :reason",
    PORT_NOT_FOUND: "A porta :port n\xE3o foi encontrada. Confira o nome da porta e o cabo.",
    PORT_BUSY: "A porta :port est\xE1 em uso por outro programa. Feche o outro programa e tente de novo.",
    PORT_INVALID: "A porta :port n\xE3o \xE9 v\xE1lida. Use, por exemplo, COM1, /dev/ttyUSB0 ou TCP:192.168.0.10:4001.",
    PORT_CLOSED: "A porta :port est\xE1 fechada. Abra a porta e tente de novo.",
    DEPENDENCY_MISSING: "Falta o pacote :pkg para usar :feature. Instale com npm install :pkg.",
    DEPENDENCY_LOAD_FAILED: "O pacote :pkg est\xE1 instalado, mas n\xE3o carregou (:reason). Reinstale ou recompile para esta vers\xE3o do Node ou do Electron.",
    NOT_SUPPORTED: "A balan\xE7a :model n\xE3o aceita :feature.",
    CANCELLED: "Leitura da balan\xE7a cancelada."
  }
};
function formatMessage(template, params = {}) {
  return template.replace(
    /:([A-Za-z]\w*)/g,
    (match, key) => Object.hasOwn(params, key) ? String(params[key]) : match
  );
}

// src/Exceptions/ScaleException.ts
var ScaleException = class extends Error {
  name = "ScaleException";
  code;
  params;
  constructor(code, params = {}, cause) {
    super(formatMessage(ScaleMessages.errors[code], params), cause === void 0 ? void 0 : { cause });
    this.code = code;
    this.params = params;
  }
};

// src/Exceptions/ScaleConfigException.ts
var ScaleConfigException = class extends ScaleException {
  name = "ScaleConfigException";
  constructor(params = {}, cause) {
    super("INVALID_CONFIG", params, cause);
  }
};

// src/Exceptions/ScalePortException.ts
var ScalePortException = class extends ScaleException {
  name = "ScalePortException";
  constructor(code, params = {}, cause) {
    super(code, params, cause);
  }
};

// src/Exceptions/ScaleDependencyException.ts
var ScaleDependencyException = class extends ScaleException {
  name = "ScaleDependencyException";
  /** `DEPENDENCY_LOAD_FAILED`: installed but did not load (native binary of another Node or Electron). */
  constructor(params = {}, cause, code = "DEPENDENCY_MISSING") {
    super(code, params, cause);
  }
};

// src/Exceptions/ScaleNotSupportedException.ts
var ScaleNotSupportedException = class extends ScaleException {
  name = "ScaleNotSupportedException";
  constructor(params = {}, cause) {
    super("NOT_SUPPORTED", params, cause);
  }
};

// src/Exceptions/ScaleCancelledException.ts
var ScaleCancelledException = class extends ScaleException {
  name = "ScaleCancelledException";
  constructor(params = {}, cause) {
    super("CANCELLED", params, cause);
  }
};

// src/Protocol/Base/CompatNumber.ts
var DEFAULT_DECIMAL_SEPARATOR = ",";
var INT_MIN = -2147483648;
var INT_MAX = 2147483647;
function toText(bytes) {
  let text = "";
  for (const byte of bytes) text += String.fromCharCode(byte);
  return text;
}
function trim(s) {
  let start = 0;
  let end = s.length;
  while (start < end && s.charCodeAt(start) <= 32) start++;
  while (end > start && s.charCodeAt(end - 1) <= 32) end--;
  return s.substring(start, end);
}
function copy(s, index, count) {
  if (count <= 0) return "";
  const start = Math.max(index, 1) - 1;
  return s.substring(start, start + count);
}
function pos(sub, s) {
  return sub === "" ? 0 : s.indexOf(sub) + 1;
}
function posFrom(sub, s, from) {
  return sub === "" ? 0 : s.indexOf(sub, Math.max(from, 1) - 1) + 1;
}
function posLast(sub, s) {
  return sub === "" ? 0 : s.lastIndexOf(sub) + 1;
}
function padLeft(s, length, fill = " ") {
  return s.length >= length ? s.substring(0, length) : fill.repeat(length - s.length) + s;
}
function onlyNumber(s) {
  return s.replace(/[^0-9]/g, "");
}
var FLOAT_PATTERNS = {
  ",": /^ *[+-]?(?:\d+(?:,\d*)?|,\d+)(?:[eE][+-]?\d+)? *$/,
  ".": /^ *[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)? *$/,
  any: /^ *[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)(?:[eE][+-]?\d+)? *$/
};
function hasSeparator(s, separator) {
  return separator === "any" ? /[.,]/.test(s) : s.includes(separator);
}
function toDot(s, separator) {
  return s.replace(separator === "any" ? /[.,]/ : separator, ".");
}
function strToFloat(s, separator = DEFAULT_DECIMAL_SEPARATOR) {
  if (!FLOAT_PATTERNS[separator].test(s)) return null;
  const value = Number(toDot(s.trim(), separator));
  return Number.isFinite(value) ? value : null;
}
function strToInt(s) {
  const match = /^ *([+-]?)(\$[0-9A-Fa-f]+|\d+)$/.exec(s);
  if (match === null) return null;
  const [, sign, digits = ""] = match;
  const hex = digits.startsWith("$");
  const magnitude = hex ? Number.parseInt(digits.substring(1), 16) : Number.parseInt(digits, 10);
  const value = (sign === "-" ? -1 : 1) * (hex ? magnitude > 4294967295 ? NaN : magnitude | 0 : magnitude);
  return Number.isNaN(value) || value < INT_MIN || value > INT_MAX ? null : value;
}
function decimalText(value, decimals) {
  const digits = Math.abs(value).toString().padStart(decimals + 1, "0");
  const cut2 = digits.length - decimals;
  const text = decimals > 0 ? `${digits.substring(0, cut2)}.${digits.substring(cut2)}` : digits;
  return value < 0 ? `-${text}` : text;
}

// src/Protocol/Base/FrameReaders.ts
var FrameReaders_exports = {};
__export(FrameReaders_exports, {
  CR: () => CR,
  ETX: () => ETX,
  LF: () => LF,
  STX: () => STX,
  between: () => between,
  cut: () => cut,
  delimited: () => delimited,
  fixedLength: () => fixedLength,
  lastComplete: () => lastComplete,
  lines: () => lines,
  skipLeading: () => skipLeading,
  stxCr: () => stxCr,
  stxEtx: () => stxEtx,
  stxEtxOrCr: () => stxEtxOrCr,
  stxUntil: () => stxUntil,
  untilCr: () => untilCr,
  untilLf: () => untilLf
});
var STX = 2;
var ETX = 3;
var CR = 13;
var LF = 10;
function cut(buffer, start, end) {
  return end > buffer.length ? null : { frame: buffer.slice(start, end), rest: buffer.slice(end) };
}
function delimited(open, close, trailing = 0) {
  return (buffer) => {
    const start = buffer.indexOf(open);
    const end = start < 0 ? -1 : buffer.indexOf(close, start + 1);
    return end < 0 ? null : cut(buffer, start, end + 1 + trailing);
  };
}
function between(open, close) {
  const reader = delimited(open, close);
  return (buffer) => {
    const split = reader(buffer);
    return split === null ? null : { frame: split.frame.subarray(1, -1), rest: split.rest };
  };
}
function stxUntil(terminator, trailing = 0) {
  return delimited(STX, terminator, trailing);
}
var stxEtx = stxUntil(ETX);
var stxCr = stxUntil(CR);
var stxEtxOrCr = (buffer) => {
  const start = buffer.indexOf(STX);
  const end = start < 0 ? -1 : buffer.findIndex((byte, i) => i > start && (byte === ETX || byte === CR));
  return end < 0 ? null : cut(buffer, start, end + 1);
};
function lines(count, terminator) {
  return (buffer) => {
    let end = 0;
    for (let line2 = 0; line2 < count; line2++) {
      const at = buffer.indexOf(terminator, end);
      if (at < 0) return null;
      end = at + 1;
    }
    return cut(buffer, 0, end);
  };
}
var untilCr = lines(1, CR);
var untilLf = lines(1, LF);
function skipLeading(byte, reader) {
  return (buffer) => {
    const start = buffer.findIndex((b2) => b2 !== byte);
    return start < 0 ? null : reader(buffer.subarray(start));
  };
}
function fixedLength(length) {
  if (!Number.isInteger(length) || length < 1) throw new RangeError(`fixedLength needs a positive length, got ${length}`);
  return (buffer) => {
    const start = buffer.indexOf(STX);
    return start < 0 ? null : cut(buffer, start, start + length);
  };
}
function lastComplete(reader) {
  return (buffer) => {
    let last = null;
    for (let next = reader(buffer); next !== null; next = reader(next.rest)) last = next;
    return last;
  };
}

// src/Protocol/Base/GenericParser.ts
var INTEGER_DECIMALS = 3;
var NO_DECIMALS = 0;
var STATE_BY_LETTER = { I: -1, N: -2, S: -10 };
function parseByPosition(text, position, separator) {
  if (text === "" || position.start === 0 && position.length === 0) return { code: 0, kgText: null };
  const field = trim(copy(text, position.start, position.length));
  if (field === "") return { code: -9, kgText: null, error: "EAccessViolation" };
  return parseWeightField(field, INTEGER_DECIMALS, separator, STATE_BY_LETTER);
}
function parseWeightField(field, decimals, separator, states) {
  return parseNumber(swapSeparator(field, separator), decimals, separator) ?? { code: states[field.charAt(0)] ?? 0, kgText: null };
}
function parseNumber(text, decimals, separator) {
  if (hasSeparator(text, separator)) return parseKg(text, separator);
  const units = strToInt(text);
  return units === null ? null : { code: units / 10 ** decimals, kgText: decimalText(units, decimals) };
}
function swapSeparator(text, separator) {
  return separator === "any" ? text : text.replace(/[.,]/g, separator);
}
function parseKg(text, separator) {
  const kg = strToFloat(text, separator);
  return kg === null ? null : { code: kg, kgText: toDot(trim(text), separator) };
}

// src/Protocol/Fixes/Fix09AnySeparator.ts
function numberSeparator(fixes, compat = DEFAULT_DECIMAL_SEPARATOR) {
  return fixes.has("FIX-09") ? "any" : compat;
}

// src/Protocol/Fixes/ScaleFixes.ts
var SCALE_FIX_INFO = {
  "FIX-01": { summary: "S\xF3 l\xEA quadro completo. Peda\xE7o ou lixo d\xE1 `invalid`", testCase: "golden 11 e 46, quadro pela metade" },
  "FIX-02": { summary: "O int\xE9rprete nunca lan\xE7a. O que escapava vira `invalid`", testCase: "golden 15 (vale em todos os perfis)" },
  "FIX-03": { summary: "Mant\xE9m o sinal: peso negativo vira `negative` com o kg", testCase: "golden 05, 25, 29, 30, 32, 33, 34, 52" },
  "FIX-04": { summary: "Pre\xE7o por quilo acima de 9.999,99 \xE9 recusado (o quadro s\xF3 tem 6 d\xEDgitos)", testCase: "golden 13" },
  "FIX-05": { summary: "Toledo, Magellan, 2090N e 9091: estado e casas lidos por quadro, checksum conferido", testCase: "golden 08, 09, 16, 19, 24" },
  "FIX-06": {
    summary: "Estados que eram lidos como peso: 2090 `x`, Precision com STX, Saturno `O`, Magna `I`, l\xEDquido do WT27R, contadora da Digitron UL",
    testCase: "golden 14, 45, 51, 42, 23 e um quadro do WT27R com tara"
  },
  "FIX-07": { summary: "Muller n\xE3o perde o ponto. Libratek aceita espa\xE7o depois do sinal", testCase: "golden 29 e 55" },
  "FIX-08": { summary: "WT1000 e WT3000 ABS leem um quadro s\xF3. O WT3000 ABS l\xEA `US` como inst\xE1vel", testCase: "golden 34 e 35" },
  "FIX-09": { summary: "O n\xFAmero aceita `.` e `,` em qualquer regi\xE3o", testCase: "golden 41, 44, 51 e Magellan com v\xEDrgula" },
  "FIX-10": { summary: "Marte recebe s\xF3 o `D05`, sem o ENQ antes", testCase: "pedido do golden 27" }
};
var SCALE_FIXES = Object.keys(SCALE_FIX_INFO);
var DEFAULT_PROFILE = "recommended";
var BY_PROFILE = {
  compat: [],
  recommended: ["FIX-01", "FIX-03", "FIX-04", "FIX-05", "FIX-06", "FIX-07", "FIX-08", "FIX-09"]
};
function resolveFixes(profile, overrides = {}) {
  const fixes = new Set(BY_PROFILE[profile]);
  for (const [id, on] of Object.entries(overrides)) {
    if (on === void 0) continue;
    if (!SCALE_FIXES.includes(id) || typeof on !== "boolean") {
      throw new ScaleConfigException({ reason: `A corre\xE7\xE3o ${id} n\xE3o existe ou n\xE3o est\xE1 como true ou false.` });
    }
    if (on) fixes.add(id);
    else fixes.delete(id);
  }
  return fixes;
}

// src/Protocol/Base/ScaleProtocolBase.ts
var ScaleProtocolBase = class {
  constructor(info, options = {}) {
    this.info = info;
    this.fixes = resolveFixes(options.profile ?? DEFAULT_PROFILE, options.fixes);
    this.decimalSeparator = numberSeparator(this.fixes, options.compatDecimalSeparator);
  }
  info;
  position = { start: 0, length: 0 };
  decimalSeparator;
  /** Fixes on for this instance. A model asks `fixes.has('FIX-NN')`, never the profile. */
  fixes;
  /** Bytes that ask for the weight. Empty for a scale that sends by itself. */
  request() {
    return Uint8Array.from(this.info.request);
  }
  /** Splits one frame from what arrived. Default: everything that arrived is the frame. */
  frame(buffer) {
    return buffer.length === 0 ? null : { frame: buffer, rest: new Uint8Array(0) };
  }
  /** Default parser: the weight at `position`. Models with their own format override it. */
  interpret(frame) {
    return parseByPosition(toText(frame), this.position, this.decimalSeparator);
  }
  /** Bytes that send the price per kg to the scale display. */
  pricePerKgRequest(_price) {
    throw this.notSupported("pre\xE7o por quilo");
  }
  /** Byte that toggles the tare (the same turns it on and off). */
  tareRequest() {
    throw this.notSupported("tara");
  }
  zeroRequest() {
    throw this.notSupported("zerar");
  }
  /** Byte that toggles the display (the same turns it on and off). */
  displayRequest() {
    throw this.notSupported("ligar e desligar o visor");
  }
  notSupported(feature) {
    return new ScaleNotSupportedException({ model: this.info.label, feature });
  }
};

// src/Protocol/Models/Afts.ts
var Afts = class extends ScaleProtocolBase {
  frame(buffer) {
    return stxEtx(buffer);
  }
  interpret(frame) {
    const field = [...trim(copy(toText(frame), 2, 7))].reverse().join("");
    return parseWeightField(field, NO_DECIMALS, this.decimalSeparator, STATE_BY_LETTER);
  }
};

// src/Protocol/Models/Alfa.ts
var DECIMALS = 2;
var Alfa = class extends ScaleProtocolBase {
  frame(buffer) {
    return stxEtx(buffer);
  }
  interpret(frame) {
    const r = toText(frame);
    const field = swapSeparator(copy(r, 5, 6), this.decimalSeparator);
    const number = hasSeparator(field, this.decimalSeparator) ? field : onlyNumber(field);
    return parseNumber(number, DECIMALS, this.decimalSeparator) ?? { code: STATE_BY_LETTER[copy(trim(r), 1, 1)] ?? 0, kgText: null };
  }
};

// src/Protocol/Models/Capital.ts
var Capital = class extends ScaleProtocolBase {
  frame(buffer) {
    return untilCr(buffer);
  }
  interpret(frame) {
    const r = toText(frame);
    const e = posLast("E", r);
    const field = swapSeparator(copy(r, e + 1, pos("\r", r) - e - 2), this.decimalSeparator);
    return parseKg(field, this.decimalSeparator) ?? { code: 0, kgText: null };
  }
};

// src/Protocol/Models/Digitron.ts
var DECIMALS2 = 2;
var MAX_LENGTH = 10;
var Digitron = class extends ScaleProtocolBase {
  frame(buffer) {
    return stxEtx(buffer);
  }
  interpret(frame) {
    let text = copy(toText(frame), 1, MAX_LENGTH);
    if (copy(text, 1, 1) === "") text = copy(text, 2, MAX_LENGTH);
    const etx = pos("", text);
    if (etx > 0) text = copy(text, 1, etx - 1);
    return weightOrLetter(text, DECIMALS2, this.decimalSeparator);
  }
};
function weightOrLetter(text, decimals, separator) {
  const weight = parseWeightField(text, decimals, separator, {});
  return weight.kgText !== null ? weight : { code: STATE_BY_LETTER[copy(text, 1, 1)] ?? -9, kgText: null };
}

// src/Protocol/Fixes/Fix06IgnoredStates.ts
var UNSTABLE = { code: -1, kgText: null };
var INVALID = { code: -9, kgText: null };
function unlessMoving(fixes, moving2, weight) {
  return fixes.has("FIX-06") && moving2 ? UNSTABLE : weight;
}
function afterStx(fixes, r) {
  return fixes.has("FIX-06") && copy(r, 1, 1) === "" ? copy(r, 2, r.length) : r;
}
function magnaStates(fixes) {
  return fixes.has("FIX-06") ? { N: -2, I: -1 } : { N: -2 };
}
function wt27rWeightAt(fixes) {
  return fixes.has("FIX-06") ? { sign: 28, start: 29 } : { sign: 9, start: 10 };
}
function countIsInvalid(fixes, text) {
  return fixes.has("FIX-06") && copy(text, 1, 1) === "D" ? INVALID : null;
}

// src/Protocol/Models/DigitronUl.ts
var DECIMALS3 = 2;
var MAX_LENGTH2 = 8;
var PREFIXES = ["D", "E", "F", "@"];
var DigitronUl = class extends ScaleProtocolBase {
  interpret(frame) {
    let text = copy(toText(frame), 1, MAX_LENGTH2);
    const count = countIsInvalid(this.fixes, text);
    if (count !== null) return count;
    for (const prefix of PREFIXES) {
      if (copy(text, 1, 1) === prefix) text = copy(text, 2, MAX_LENGTH2);
    }
    return weightOrLetter(text, DECIMALS3, this.decimalSeparator);
  }
};

// src/Protocol/Models/Filizola.ts
var LONG_FIELD = 10;
var LONG_HEAD = 6;
var Filizola = class extends ScaleProtocolBase {
  frame(buffer) {
    return stxEtxOrCr(buffer);
  }
  interpret(frame) {
    const r = toText(frame);
    const p = pos("", r);
    const end = posFrom("", r, p + 1) || posFrom("\r", r, p + 1) || r.length + 1;
    const field = copy(r, p + 1, end - p - 1);
    if (field.length > LONG_FIELD) return longField(field, this.decimalSeparator);
    return parseWeightField(trim(field), INTEGER_DECIMALS, this.decimalSeparator, STATE_BY_LETTER);
  }
};
function longField(field, separator) {
  const value = strToFloat(copy(field, 1, LONG_HEAD), separator);
  if (value === null) return { code: STATE_BY_LETTER[copy(trim(field), 1, 1)] ?? 0, kgText: null };
  return { code: value / 10 ** INTEGER_DECIMALS, kgText: Number.isInteger(value) ? decimalText(value, INTEGER_DECIMALS) : String(value / 10 ** INTEGER_DECIMALS) };
}

// src/Protocol/Fixes/Fix10MarteRequest.ts
var ENQ2 = 5;
function marteRequest(fixes, request) {
  return fixes.has("FIX-10") && request[0] === ENQ2 ? request.subarray(1) : request;
}

// src/Protocol/Models/Generic.ts
var Generic = class extends ScaleProtocolBase {
  request() {
    const request = super.request();
    return this.info.model === "marte" ? marteRequest(this.fixes, request) : request;
  }
};

// src/Protocol/Models/Lenke.ts
var FIELD_LENGTH = 8;
var STATE_BY_STATUS = { MP: -1, MN: -2 };
var lastFrame = lastComplete(stxCr);
var Lenke = class extends ScaleProtocolBase {
  frame(buffer) {
    return lastFrame(buffer);
  }
  interpret(frame) {
    const r = toText(frame);
    const state2 = STATE_BY_STATUS[copy(r, 9, 2)];
    if (state2 !== void 0) return { code: state2, kgText: null };
    const field = trim(copy(r, this.position.start, FIELD_LENGTH));
    return parseNumber(field, INTEGER_DECIMALS, this.decimalSeparator) ?? { code: 0, kgText: null };
  }
};

// src/Protocol/Fixes/Fix07SignSpaces.ts
function signNextToDigits(fixes, text) {
  return fixes.has("FIX-07") ? text.replace(/([+-])( +)/g, "$2$1") : text;
}
function mullerDropsDot(fixes) {
  return !fixes.has("FIX-07");
}

// src/Protocol/Models/Libratek.ts
var lastLine = lastComplete(untilLf);
var Libratek = class extends ScaleProtocolBase {
  frame(buffer) {
    return lastLine(buffer);
  }
  interpret(frame) {
    return parseByPosition(signNextToDigits(this.fixes, toText(frame)), this.position, this.decimalSeparator);
  }
};

// src/Protocol/Fixes/Fix03KeepSign.ts
function keepSign(fixes, result, sign) {
  if (!fixes.has("FIX-03") || sign !== "-" || result.kgText === null || result.code <= 0) return result;
  return { code: -result.code, kgText: `-${result.kgText}` };
}
function signsToDrop(fixes) {
  return fixes.has("FIX-03") ? /\+/g : /[+-]/g;
}

// src/Protocol/Models/LibratekWt3000ir.ts
var LibratekWt3000ir = class extends ScaleProtocolBase {
  frame(buffer) {
    return untilLf(buffer);
  }
  interpret(frame) {
    const r = toText(frame);
    const text = swapSeparator(trim(copy(r, 1, 19)), this.decimalSeparator);
    switch (copy(text, 1, 2)) {
      case "ST":
        const weight = parseKg(copy(text, 8, 8), this.decimalSeparator);
        return weight === null ? { code: -9, kgText: null, error: "EConvertError" } : keepSign(this.fixes, weight, copy(text, 7, 1));
      case "OL":
        return { code: copy(r, 7, 1) === "-" ? -2 : -10, kgText: null };
      case "US":
        return { code: -1, kgText: null };
      default:
        return { code: -9, kgText: null };
    }
  }
};

// src/Protocol/Models/Lider.ts
var SOH = 1;
var lastFrame2 = lastComplete(delimited(SOH, STX));
var Lider = class extends ScaleProtocolBase {
  frame(buffer) {
    return lastFrame2(buffer);
  }
  interpret(frame) {
    const r = toText(frame);
    const end = posLast("E", r) || posLast("I", r);
    if (end === 0) return { code: 0, kgText: null };
    if (copy(r, end, 1) === "I") return { code: -1, kgText: null };
    const soh = posLast("", copy(r, 1, end - 1));
    const field = copy(r, soh + 1, end - soh - 1).replaceAll(" ", "0");
    return parseKg(swapSeparator(field, this.decimalSeparator), this.decimalSeparator) ?? { code: 0, kgText: null };
  }
};

// src/Protocol/Models/LucasTec.ts
var LucasTec = class extends ScaleProtocolBase {
  frame(buffer) {
    return untilCr(buffer);
  }
  interpret(frame) {
    const r = toText(frame);
    if (pos("kg B ", r) === 0) return { code: 0, kgText: null };
    const [gross, tare, net] = ["B", "T", "L"].map((label) => this.labeled(r, label));
    if (gross === void 0 || tare === void 0 || net === void 0) return { code: -9, kgText: null, error: "EConvertError" };
    if (tare.code > gross.code) return { code: -2, kgText: null };
    return net.code > 0 ? net : gross;
  }
  /** The number between the last space and ` kg <label>`. */
  labeled(r, label) {
    const at = pos(` kg ${label}`, r);
    const before = copy(r, 1, at - 1);
    const weight = parseWeightField(copy(before, posLast(" ", before) + 1, before.length), INTEGER_DECIMALS, this.decimalSeparator, {});
    return at > 0 && weight.kgText !== null ? weight : void 0;
  }
};

// src/Protocol/Fixes/Fix05ToledoStatusBits.ts
var INVALID2 = { code: -9, kgText: null };
var A_CR_OFFSET = 21;
var S1_MOTION = 1;
var S1_OUT_OF_RANGE = 8;
var S2_TWO_DECIMALS = 8;
var byteAt = (r, index) => copy(r, index, 1).charCodeAt(0);
function interpretAFrame(r, p, separator) {
  const cr = p + A_CR_OFFSET;
  if (p === 0 || copy(r, cr, 1) !== "\r") return null;
  if (!checksumOk(r, p, cr)) return INVALID2;
  const s1 = byteAt(r, p + 1);
  if ((s1 & S1_OUT_OF_RANGE) !== 0) return { code: -10, kgText: null };
  if ((s1 & S1_MOTION) !== 0) return { code: -1, kgText: null };
  const decimals = (byteAt(r, p + 8) & S2_TWO_DECIMALS) !== 0 ? 2 : INTEGER_DECIMALS;
  return parseNumber(trim(copy(r, p + 2, 6)), decimals, separator) ?? INVALID2;
}
function checksumOk(r, first, last) {
  const checksum = copy(r, last + 1, 1);
  if (checksum === "") return false;
  let sum = checksum.charCodeAt(0);
  for (let i = first; i <= last; i++) sum += byteAt(r, i);
  return (sum & 127) === 0;
}

// src/Protocol/Models/Magellan.ts
var TWO_DECIMALS = 2;
var TWO_DECIMALS_BIT = 8;
var A_LONGER_THAN = 20;
var A_LENGTH_UP_TO_CR = 22;
var Magellan = class extends ScaleProtocolBase {
  /** Implied decimals of an integer weight. An A frame with the bit on switches to 2 and it sticks. */
  decimals = INTEGER_DECIMALS;
  frame(buffer) {
    return magellanFrame(buffer);
  }
  interpret(frame) {
    const r = toText(frame);
    if (this.fixes.has("FIX-05") && r.length > A_LONGER_THAN) return interpretAFrame(r, pos("", r), this.decimalSeparator) ?? { code: -9, kgText: null };
    const field = trim(this.weightField(r));
    if (this.decimalSeparator === "." && field.includes(",")) return { code: STATE_BY_LETTER[copy(field, 1, 1)] ?? 0, kgText: null };
    return parseWeightField(field, this.decimals, this.decimalSeparator, STATE_BY_LETTER);
  }
  weightField(r) {
    const p = pos("", r);
    if (r.length > A_LONGER_THAN) {
      if ((copy(r, 9, 1).charCodeAt(0) & TWO_DECIMALS_BIT) !== 0) this.decimals = TWO_DECIMALS;
      return copy(r, p + 2, 6);
    }
    const end = posFrom("", r, p + 1) || posFrom("\r", r, p + 1) || r.length + 1;
    return copy(r, p + 1, end - p - 1);
  }
};
var magellanFrame = (buffer) => {
  const split = stxEtxOrCr(buffer);
  if (split === null || split.frame.length !== A_LENGTH_UP_TO_CR || split.frame.at(-1) !== CR) return split;
  const start = buffer.length - split.rest.length - split.frame.length;
  return cut(buffer, start, start + A_LENGTH_UP_TO_CR + 1);
};

// src/Protocol/Models/Magna.ts
var LONG_FIELD2 = 10;
var Magna = class extends ScaleProtocolBase {
  frame(buffer) {
    return untilCr(buffer);
  }
  interpret(frame) {
    const r = toText(frame);
    const text = copy(r, posLast("	", r), posLast("\r", r) - 1);
    const space = pos(" ", text);
    let field = copy(text, space + 1, pos("k", text) - space - 1);
    if (field.length > LONG_FIELD2) field = copy(field, 1, 6);
    return parseWeightField(field, INTEGER_DECIMALS, this.decimalSeparator, magnaStates(this.fixes));
  }
};

// src/Protocol/Models/Marel.ts
var WEIGHT_OFFSET = 14;
var FIELD_LENGTH2 = 9;
var lastFrame3 = lastComplete(fixedLength(WEIGHT_OFFSET + FIELD_LENGTH2));
var Marel = class extends ScaleProtocolBase {
  frame(buffer) {
    return lastFrame3(buffer);
  }
  interpret(frame) {
    const r = toText(frame);
    const field = trim(copy(r, posLast("", r) + WEIGHT_OFFSET, FIELD_LENGTH2));
    return weightOrLetter(field, NO_DECIMALS, this.decimalSeparator);
  }
};

// src/Protocol/Models/Micheletti.ts
var Micheletti = class extends ScaleProtocolBase {
  frame(buffer) {
    return stxEtx(buffer);
  }
  interpret(frame) {
    const field = swapSeparator(trim(copy(toText(frame), 4, 7)), this.decimalSeparator);
    return parseKg(field, this.decimalSeparator) ?? { code: 0, kgText: null };
  }
};

// src/Protocol/Models/MullerRinnert.ts
var FIELD_LENGTH3 = 7;
var MullerRinnert = class extends ScaleProtocolBase {
  frame(buffer) {
    return stxEtx(buffer);
  }
  interpret(frame) {
    const r = toText(frame);
    const sign = pos("+", r) || (this.fixes.has("FIX-03") ? pos("-", r) : 0);
    let text = sign > 0 ? copy(r, sign + 1, FIELD_LENGTH3) : r;
    if (copy(text, text.length, 1) === "") text = copy(text, 1, text.length - 1);
    else if (this.info.model === "muller" && mullerDropsDot(this.fixes)) text = onlyNumber(text);
    const weight = parseWeightField(text, NO_DECIMALS, this.decimalSeparator, {});
    return weight.kgText !== null ? keepSign(this.fixes, weight, copy(r, sign, 1)) : { code: STATE_BY_LETTER[copy(trim(text), 1, 1)] ?? 0, kgText: null };
  }
};

// src/Protocol/Models/Precision.ts
var DIGITS = 6;
var STATE_BY_STATUS2 = { G: 0, F: 0, A: -1, "@": -1, H: -2, T: -2, M: -2, L: -2, I: -2 };
var lastLine2 = lastComplete(untilCr);
var Precision = class extends ScaleProtocolBase {
  frame(buffer) {
    return lastLine2(buffer);
  }
  interpret(frame) {
    const r = afterStx(this.fixes, toText(frame));
    if (r === "") return { code: -9, kgText: null, error: "EAccessViolation" };
    const state2 = STATE_BY_STATUS2[copy(r, 1, 1)];
    if (state2 !== void 0) return { code: state2, kgText: null };
    const end = pos("\r", r) || r.length + 1;
    return parseNumber(copy(r, end - DIGITS, DIGITS), INTEGER_DECIMALS, this.decimalSeparator) ?? { code: 0, kgText: null };
  }
};

// src/Protocol/Fixes/Fix04PriceLimit.ts
var MAX_PRICE_CENTS = 999999;
function checkPriceFits(fixes, cents) {
  if (fixes.has("FIX-04") && cents > MAX_PRICE_CENTS) {
    throw new ScaleConfigException({ reason: "O pre\xE7o por quilo vai at\xE9 9.999,99. A balan\xE7a n\xE3o mostra um pre\xE7o maior." });
  }
}

// src/Protocol/Base/SelfCheckout.ts
var TARE = 84;
var ZERO = 90;
var DISPLAY = 76;
var PRICE_DIGITS = 6;
var SELF_CHECKOUT_LETTERS = { ...STATE_BY_LETTER, C: -11, E: -12 };
var SELF_CHECKOUT_STATES = [
  ["+III,III", "IIIII"],
  ["-III,III", "NNNNN"],
  ["+SSS,SSS", "SSSSS"]
];
var SelfCheckout = class extends ScaleProtocolBase {
  tareRequest() {
    return Uint8Array.of(TARE);
  }
  zeroRequest() {
    return Uint8Array.of(ZERO);
  }
  displayRequest() {
    return Uint8Array.of(DISPLAY);
  }
  /** STX + price in cents with 6 digits + ETX. Seven digits keep only the first six, like the original (FIX-04 refuses them). */
  pricePerKgRequest(price) {
    if (!Number.isFinite(price) || price < 0) {
      throw new ScaleConfigException({ reason: "O pre\xE7o por quilo precisa ser um n\xFAmero a partir de zero." });
    }
    const cents = Math.round(price * 100);
    checkPriceFits(this.fixes, cents);
    const digits = padLeft(String(cents), PRICE_DIGITS, "0");
    return Uint8Array.from([STX, ...Array.from(digits, (c) => c.charCodeAt(0)), ETX]);
  }
  /** Turns the Self-Checkout format into the letters. Drops every sign (a negative weight reads as positive) unless FIX-03 is on. */
  fixWeightText(text) {
    let fixed = trim(text);
    for (const [from, to] of SELF_CHECKOUT_STATES) fixed = fixed.replaceAll(from, to);
    return fixed.replace(signsToDrop(this.fixes), "");
  }
};

// src/Protocol/Models/Ramuza.ts
var lastFrame4 = lastComplete(stxEtxOrCr);
var Ramuza = class extends SelfCheckout {
  frame(buffer) {
    return lastFrame4(buffer);
  }
  interpret(frame) {
    const r = toText(frame);
    const p = posLast("", r);
    const etx = posFrom("", r, p + 1);
    const text = etx > 0 ? copy(r, p + 1, etx - p - 1) : sof06Field(r, p);
    return parseWeightField(this.fixWeightText(text), INTEGER_DECIMALS, this.decimalSeparator, SELF_CHECKOUT_LETTERS);
  }
};
function sof06Field(r, p) {
  const end = posFrom("\r", r, p + 1) || r.length + 1;
  return copy(r, p + 1, end - p - 1).replaceAll("kg", "");
}

// src/Protocol/Models/Saturno.ts
var NO_MARK_LENGTH = 9;
var Saturno = class extends ScaleProtocolBase {
  frame(buffer) {
    return untilLf(buffer);
  }
  interpret(frame) {
    const text = cleanText(toText(frame));
    const mark = pos("E", text) || pos("O", text);
    const field = mark > 0 ? copy(text, 1, mark - 1) : copy(text, 1, NO_MARK_LENGTH);
    const weight = parseKg(field, this.decimalSeparator) ?? { code: STATE_BY_LETTER[copy(field, 1, 1)] ?? 0, kgText: null };
    return unlessMoving(this.fixes, mark > 0 && copy(text, mark, 1) === "O", weight);
  }
};
function cleanText(r) {
  return r.replace(/[\xb0-\xb9]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 128)).replace(/\r|\n|\[CR\]|\[LF\]/g, "").replace(/[a-z]/g, (c) => c.toUpperCase());
}

// src/Protocol/Models/Siciliano.ts
var IP09_ETX_AT = 15;
var stxEtxCsLf = stxUntil(ETX, 2);
var CONVERT_ERROR = { code: -9, kgText: null, error: "EConvertError" };
var Siciliano = class extends ScaleProtocolBase {
  frame(buffer) {
    return stxEtxCsLf(buffer);
  }
  interpret(frame) {
    const r = toText(frame);
    const ip09 = copy(r, 1, 1) === "" && copy(r, IP09_ETX_AT, 1) === "" || pos("", r) - pos("", r) === IP09_ETX_AT - 1;
    return ip09 ? this.ip09(r) : this.ip10(r);
  }
  ip09(r) {
    if (copy(r, 5, 1) === "-") return { code: -2, kgText: null };
    return parseWeightField(copy(r, 6, 6), NO_DECIMALS, this.decimalSeparator, { N: -2 });
  }
  /** Converted before the separator swap and without a guard: on a comma machine the error escaped to the app. */
  ip10(r) {
    const tare = parseKg(copy(r, 16, 6), this.decimalSeparator);
    const gross = parseKg(copy(r, 5, 6), this.decimalSeparator);
    if (tare === null || gross === null) return CONVERT_ERROR;
    return copy(r, 4, 1) === "-" ? { code: -2, kgText: null } : gross;
  }
};

// src/Protocol/Models/Toledo.ts
var STX_CHAR = "";
var ETX_CHAR = "";
var CR_CHAR = "\r";
var DLE = 16;
var TWO_DECIMALS2 = 2;
var TWO_DECIMALS_BIT2 = 8;
var ETH_ETX_OFFSET = 60;
var P03_LENGTH = 17;
var P03_CR_OFFSET = 16;
var Toledo = class extends SelfCheckout {
  /** Implied decimals of an integer weight. An A or P03 frame with the bit on switches to 2 and it sticks. */
  decimals = INTEGER_DECIMALS;
  frame(buffer) {
    return lastToledoFrame(buffer);
  }
  interpret(frame) {
    const r = toText(frame);
    if (this.fixes.has("FIX-05")) {
      const aFrame = interpretAFrame(r, pos(STX_CHAR, r), this.decimalSeparator) ?? interpretAFrame(r, posLast(STX_CHAR, r), this.decimalSeparator);
      if (aFrame !== null) return aFrame;
    }
    const field = this.fixWeightText(this.weightField(r));
    if (field === "") return { code: 0, kgText: null };
    return parseWeightField(field, this.decimals, this.decimalSeparator, SELF_CHECKOUT_LETTERS);
  }
  /** Finds the format (the order matters, it is how the scale is told apart) and cuts the weight field. */
  weightField(r) {
    const p = posLast(STX_CHAR, r);
    if (copy(r, p + 1, 2) === "02" && copy(r, p + ETH_ETX_OFFSET, 1) === ETX_CHAR) return copy(r, p + 6, 6);
    if (copy(r, p + A_CR_OFFSET, 1) === CR_CHAR) {
      this.stickTwoDecimals(copy(r, 9, 1));
      return copy(r, p + 2, 6);
    }
    const etx = posFrom(ETX_CHAR, r, p + 1);
    if (etx > 0) return copy(r, p + 1, etx - p - 1);
    const p03 = p03Start(r);
    if (p03 !== null) {
      const frame = copy(r, p03, P03_LENGTH);
      if (!this.fixes.has("FIX-05")) this.stickTwoDecimals(copy(frame, 2, 1));
      return copy(frame, 5, 6);
    }
    const cr = posFrom(CR_CHAR, r, p + 1);
    const end = cr > 0 ? cr : r.length + 1;
    return copy(r, p + 1, end - p - 1).replaceAll("kg", "");
  }
  /** Never goes back to 3 decimals (the original only reset it when the model changed). */
  stickTwoDecimals(status) {
    if ((status.charCodeAt(0) & TWO_DECIMALS_BIT2) !== 0) this.decimals = TWO_DECIMALS2;
  }
};
function p03Start(r) {
  if (copy(r, 1, 1) === STX_CHAR && copy(r, 1 + P03_CR_OFFSET, 1) === CR_CHAR) return 1;
  const start = pos(STX_CHAR, r);
  const cr = posFrom(CR_CHAR, r, start + 1);
  const end = cr > 0 ? cr : r.length + 1;
  return end - start === P03_CR_OFFSET ? start : null;
}
var toledoFrame = (buffer) => {
  const start = buffer.indexOf(STX);
  if (start < 0) return null;
  for (let i = start + 1; i < buffer.length; i++) {
    const byte = buffer[i];
    if (byte !== ETX && byte !== CR) continue;
    const hasChecksum = byte === CR ? i - start === A_CR_OFFSET : buffer[i - 1] === DLE;
    return cut(buffer, start, hasChecksum ? i + 2 : i + 1);
  }
  return null;
};
var lastToledoFrame = lastComplete(toledoFrame);

// src/Protocol/Models/Toledo2090.ts
var STX_CHAR2 = "";
var INVALID3 = { code: -9, kgText: null };
var DECIMALS_BY_LENGTH = { 16: 3, 17: 2 };
var Toledo2090 = class extends ScaleProtocolBase {
  frame(buffer) {
    return twoLines(buffer);
  }
  interpret(frame) {
    const text = toText(frame);
    if (text === "") return INVALID3;
    const line2 = splitLines(text)[1];
    if (line2 === void 0) return { ...INVALID3, error: "EStringListError" };
    const decimals = DECIMALS_BY_LENGTH[line2.length];
    if (decimals === void 0 || copy(line2, 1, 1) !== STX_CHAR2 && copy(line2, 2, 1) !== STX_CHAR2) return INVALID3;
    const weight = parseWeightField(copy(line2, 5, 7), decimals, this.decimalSeparator, {});
    if (weight.kgText === null) return INVALID3;
    switch (copy(line2, 3, 1).toLowerCase()) {
      case "r":
        return weight.code === 0 ? weight : { code: -weight.code, kgText: negated(weight.kgText) };
      case "s":
        return { code: -10, kgText: null };
      case "x":
        return unlessMoving(this.fixes, true, weight);
      default:
        return weight;
    }
  }
};
function negated(kgText) {
  return kgText.startsWith("-") ? kgText.substring(1) : `-${kgText.replace(/^\+/, "")}`;
}
function splitLines(text) {
  const nul = pos("\0", text);
  const parts = (nul > 0 ? copy(text, 1, nul - 1) : text).split(/\r\n|\r|\n/);
  if (parts.at(-1) === "") parts.pop();
  return parts;
}
var twoLines = lines(2, CR);

// src/Protocol/Models/Toledo2090N.ts
var EMPTY = { code: 0, kgText: null };
var STATE_WITHOUT_TARE = { x: -1, r: -2, s: -10 };
var STATE_WITH_TARE = { y: -1, s: 0 };
var Toledo2090N = class extends ScaleProtocolBase {
  frame(buffer) {
    return stxCr(buffer);
  }
  interpret(frame) {
    const r = toText(frame);
    const p = pos("", r);
    const weightField = trim(copy(r, p + 4, 6));
    if (weightField === "") return EMPTY;
    const fixed = this.fixes.has("FIX-05");
    const weight = parseWeightField(weightField, INTEGER_DECIMALS, this.decimalSeparator, {});
    const tare = parseWeightField(trim(copy(r, p + 10, 6)), INTEGER_DECIMALS, this.decimalSeparator, {});
    if (weight.kgText === null || tare.kgText === null && !fixed) return EMPTY;
    const states = tare.code > 0 ? STATE_WITH_TARE : STATE_WITHOUT_TARE;
    const state2 = states[copy(r, fixed ? p + 2 : 3, 1)];
    return state2 === void 0 ? weight : { code: state2, kgText: null };
  }
};

// src/Protocol/Models/Toledo2180.ts
var Toledo2180 = class extends ScaleProtocolBase {
  /** One line per frame. The session reads the lines the registry asks for. */
  frame(buffer) {
    return untilCr(buffer);
  }
  interpret(frame) {
    const r = toText(frame);
    if (r === "") return { code: 0, kgText: null };
    const tick2 = pos("`", r);
    const field = tick2 > 0 ? trim(copy(r, tick2 + 1, 6)) : "I";
    return parseWeightField(field, NO_DECIMALS, this.decimalSeparator, {});
  }
};

// src/Protocol/Models/Toledo9091.ts
var frameWithChecksum = stxUntil(CR, 1);
var Toledo9091 = class extends ScaleProtocolBase {
  frame(buffer) {
    return frameWithChecksum(buffer);
  }
  interpret(frame) {
    const r = toText(frame);
    const p = pos("", r);
    if (p === 0) return { code: -9, kgText: null };
    if (this.fixes.has("FIX-05")) return this.fixedWeight(r, p);
    const start = copy(r, 4, 1) === " " ? 5 : 4;
    const units = strToInt(copy(r, start, 6)) ?? 0;
    return { code: units, kgText: decimalText(units, 0) };
  }
  /** FIX-05: the spacer of the 8530/8540 is the byte after SWC (relative to the STX) and the weight has 3 decimals, like the rest of the family. */
  fixedWeight(r, p) {
    const start = copy(r, p + 4, 1) === " " ? p + 5 : p + 4;
    return parseNumber(copy(r, start, 6), INTEGER_DECIMALS, this.decimalSeparator) ?? { code: -9, kgText: null };
  }
};

// src/Protocol/Models/ToledoBcs21.ts
var lastStxCr = lastComplete(stxUntil(CR));
var STATE_BY_PREFIX = { "S-": -2, "D+": -1, "D-": -1 };
var ToledoBcs21 = class extends ScaleProtocolBase {
  frame(buffer) {
    return lastStxCr(buffer);
  }
  interpret(frame) {
    const r = toText(frame);
    const p = posLast("", r);
    const cr = posFrom("\r", r, p + 1);
    const text = cr > 0 ? copy(r, p + 1, cr - p - 1) : "";
    const prefix = copy(text, 1, 2);
    if (prefix !== "S+") return { code: STATE_BY_PREFIX[prefix] ?? 0, kgText: null };
    const weight = parseWeightField(trim(copy(text, 3, 8)), NO_DECIMALS, this.decimalSeparator, {});
    return weight.kgText === null ? { code: -9, kgText: null } : weight;
  }
};

// src/Protocol/Models/Trentin.ts
var DIGITS2 = 6;
var CONDEC_START = 3;
var CONDEC_LENGTH = 7;
var STATE_BY_LETTER2 = { O: -10, M: -11 };
var line = skipLeading(LF, untilCr);
var Trentin = class extends ScaleProtocolBase {
  frame(buffer) {
    return line(buffer);
  }
  interpret(frame) {
    const r = toText(frame);
    const condec = pos("", r) > 0;
    const field = condec ? copy(r, CONDEC_START, CONDEC_LENGTH) : el05Field(r);
    const number = parseNumber(swapSeparator(field, this.decimalSeparator), INTEGER_DECIMALS, this.decimalSeparator);
    return number === null ? { code: STATE_BY_LETTER2[copy(field, 1, 1)] ?? 0, kgText: null } : keepSign(this.fixes, number, condec ? copy(r, CONDEC_START - 1, 1) : "");
  }
};
function el05Field(r) {
  const cr = pos("\r", r);
  return cr > DIGITS2 ? onlyNumber(copy(r, cr - DIGITS2, DIGITS2)) : "0";
}

// src/Protocol/Models/Urano.ts
var Urano = class extends ScaleProtocolBase {
  interpret(frame) {
    const r = toText(frame);
    const colon = pos(":", r) || pos("N0", r);
    if (copy(r, pos("PESO", r) - 2, 1) === " ") return { code: -1, kgText: null };
    if (copy(r, colon + 1, 1) === "-") return { code: -2, kgText: null };
    const field = copy(r, colon + 2, pos("g", r) - 2 - (colon + 1));
    return parseWeightField(field, INTEGER_DECIMALS, this.decimalSeparator, {});
  }
};

// src/Protocol/Models/UranoPop.ts
var STATES = { I: -1, N: -2 };
var P2_BACK = 7;
var P2_LENGTH = 6;
var UranoPop = class extends ScaleProtocolBase {
  interpret(frame) {
    const r = toText(frame);
    let field = "";
    if (pos("PESO L:", r) > 0) {
      const start = pos(":", r) + 2;
      field = copy(r, start, pos("g", r) - 1 - start);
    } else if (pos("kg", r) > 0) {
      field = copy(r, pos("kg", r) - P2_BACK, P2_LENGTH);
    }
    return parseWeightField(trim(field), INTEGER_DECIMALS, this.decimalSeparator, STATES);
  }
};

// src/Protocol/Fixes/Fix08SingleFrame.ts
var twoLines2 = lines(2, LF);
var lastLine3 = lastComplete(untilLf);
function weightechFrame(fixes) {
  return fixes.has("FIX-08") ? lastLine3 : twoLines2;
}
function weightechFrameStart(fixes, r) {
  if (!fixes.has("FIX-08")) return pos("\n", r) + 1;
  const body = r.endsWith("\n") ? copy(r, 1, r.length - 1) : r;
  return posLast("\n", body) + 1;
}
function weightechUsUnstable(fixes, text) {
  return fixes.has("FIX-08") && copy(text, 1, 2) === "US";
}

// src/Protocol/Models/WeightechWt1000.ts
var WeightechWt1000 = class extends ScaleProtocolBase {
  frameLength = 25;
  weightAt = { start: 19, length: 7 };
  frame(buffer) {
    return weightechFrame(this.fixes)(buffer);
  }
  interpret(frame) {
    const r = toText(frame);
    const text = copy(r, weightechFrameStart(this.fixes, r), this.frameLength);
    if (text.length !== this.frameLength) return { code: 0, kgText: null };
    if (this.unstable(text)) return { code: -1, kgText: null };
    const field = swapSeparator(copy(text, this.weightAt.start, this.weightAt.length), this.decimalSeparator);
    return keepSign(this.fixes, parseKg(field, this.decimalSeparator) ?? { code: 0, kgText: null }, copy(text, this.weightAt.start - 1, 1));
  }
  unstable(text) {
    return copy(text, 1, 1) === "1";
  }
};

// src/Protocol/Models/WeightechWt27rEth.ts
var FIELD_LENGTH4 = 6;
var OVERLOAD_FIELD = "999999";
var WeightechWt27rEth = class extends ScaleProtocolBase {
  frame(buffer) {
    return untilLf(buffer);
  }
  interpret(frame) {
    const text = trim(toText(frame));
    const at = wt27rWeightAt(this.fixes);
    const field = copy(text, at.start, FIELD_LENGTH4);
    if (copy(text, 1, 1) === "I") return { code: -1, kgText: null };
    if (copy(text, at.sign, 1) === "-") return { code: -2, kgText: null };
    if (field === OVERLOAD_FIELD) return { code: -10, kgText: null };
    if (field.length !== FIELD_LENGTH4) return { code: 0, kgText: null };
    const decimals = copy(text, 4, 2) === "kg" ? 0 : 3;
    return parseWeightField(field, decimals, this.decimalSeparator, {});
  }
};

// src/Protocol/Models/WeightechWt3000Abs.ts
var WeightechWt3000Abs = class extends WeightechWt1000 {
  frameLength = 16;
  weightAt = { start: 8, length: 7 };
  unstable(text) {
    return super.unstable(text) || weightechUsUnstable(this.fixes, text);
  }
};

// src/Protocol/Models/WeightFm1Fm2Fm9.ts
var PACKET_LENGTH = 19;
var STATUSES = ["ST", "US", "OL"];
var TYPES = ["GS", "NT", "TR"];
var SIGNS = ["+", "-"];
var INVALID4 = { code: -9, kgText: null };
function parseFm1Fm2Fm9(text, separator, fixes) {
  const all = trim(text);
  const packet = trim(copy(all, posLast("\n", all) + 1, PACKET_LENGTH));
  const status = copy(packet, 1, 2);
  const sign = copy(packet, 7, 1);
  if (packet.length !== PACKET_LENGTH || !STATUSES.includes(status) || !TYPES.includes(copy(packet, 4, 2)) || !SIGNS.includes(sign)) {
    return INVALID4;
  }
  switch (status) {
    case "US":
      return { code: -1, kgText: null };
    case "OL":
      return { code: sign === "-" ? -2 : -10, kgText: null };
    default:
      return keepSign(fixes, parseKg(swapSeparator(copy(packet, 8, 8), separator), separator) ?? { code: 0, kgText: null }, sign);
  }
}

// src/Protocol/Models/WeightechWt3000irAbs.ts
var lastPacket = lastComplete(untilLf);
var WeightechWt3000irAbs = class extends ScaleProtocolBase {
  frame(buffer) {
    return lastPacket(buffer);
  }
  interpret(frame) {
    return parseFm1Fm2Fm9(toText(frame), this.decimalSeparator, this.fixes);
  }
};

// src/Protocol/Models/WeighTruTest.ts
var OPEN = 91;
var CLOSE = 93;
var SEPARATOR = ",";
var inBrackets = between(OPEN, CLOSE);
var WeighTruTest = class extends ScaleProtocolBase {
  frame(buffer) {
    return inBrackets(buffer);
  }
  interpret(frame) {
    const r = toText(frame);
    if (copy(r, 1, 1) === "U") return { code: -1, kgText: null };
    return parseKg(swapSeparator(r, SEPARATOR), SEPARATOR) ?? { code: 0, kgText: null };
  }
};

// src/Protocol/Base/ProtocolFactory.ts
var PROTOCOLS = {
  none: Generic,
  generic: Generic,
  marte: Generic,
  toledo: Toledo,
  "toledo-2090": Toledo2090,
  "toledo-2090n": Toledo2090N,
  "toledo-2180": Toledo2180,
  "toledo-ti420": Toledo2180,
  "toledo-9091": Toledo9091,
  "toledo-bcs21": ToledoBcs21,
  filizola: Filizola,
  digitron: Digitron,
  "digitron-ul": DigitronUl,
  magellan: Magellan,
  ramuza: Ramuza,
  muller: MullerRinnert,
  rinnert: MullerRinnert,
  libratek: Libratek,
  "libratek-wt3000ir": LibratekWt3000ir,
  "weightech-wt3000ir-abs": WeightechWt3000irAbs,
  "weightech-wt3000-abs": WeightechWt3000Abs,
  "weightech-wt1000": WeightechWt1000,
  "weightech-wt27r-eth": WeightechWt27rEth,
  urano: Urano,
  "urano-udc": Urano,
  "urano-pop": UranoPop,
  lucastec: LucasTec,
  siciliano: Siciliano,
  magna: Magna,
  lider: Lider,
  "lenke-lk2500": Lenke,
  precision: Precision,
  afts: Afts,
  alfa: Alfa,
  micheletti: Micheletti,
  "marel-cg62xl": Marel,
  capital: Capital,
  saturno: Saturno,
  trentin: Trentin,
  "weigh-tru-test": WeighTruTest
};
function createProtocol(model, options = {}) {
  const info = ScaleModels[model];
  if (info === void 0) throw new ScaleConfigException({ reason: `O modelo ${String(model)} n\xE3o existe.` });
  const protocol = new PROTOCOLS[model](info, options);
  if (options.position !== void 0) protocol.position = checkedPosition(options.position);
  return protocol;
}
function checkedPosition(position) {
  const { start, length } = position;
  if (!Number.isInteger(start) || !Number.isInteger(length) || start < 0 || length < 0) {
    throw new ScaleConfigException({ reason: "A posi\xE7\xE3o do peso precisa de in\xEDcio e tamanho inteiros, a partir de 0." });
  }
  return { start, length };
}

// src/Protocol/Base/ReadingFactory.ts
var STATE_BY_CODE = {
  [-1]: WeightStatus.UNSTABLE,
  [-2]: WeightStatus.NEGATIVE,
  [-10]: WeightStatus.OVERLOAD,
  [-11]: WeightStatus.NOT_READY,
  [-12]: WeightStatus.NOT_READY
};
var TIMEOUT_OR_ERROR = -9;
function toReading(interpretation, raw, alive, at = Date.now(), options = {}) {
  const { code, error } = interpretation;
  const base = { compatCode: code, raw, alive, at };
  const places = Math.round(Math.log10(options.divisor ?? 1));
  const kgText = interpretation.kgText === null ? null : shiftPoint(interpretation.kgText, places);
  const kg = code / 10 ** places;
  if (error !== void 0) return { ...base, ...state(WeightStatus.INVALID), compatError: error };
  const signedWeight = interpretation.kgText !== null && options.fixes?.has("FIX-03") === true;
  if (code === TIMEOUT_OR_ERROR && !signedWeight) return { ...base, ...state(alive ? WeightStatus.INVALID : WeightStatus.NO_RESPONSE) };
  const status = signedWeight ? void 0 : STATE_BY_CODE[code];
  if (status !== void 0) return { ...base, ...state(status) };
  if (code < 0) return { ...base, status: WeightStatus.NEGATIVE, kg, kgText, message: ScaleMessages.status.negative };
  const minKg = options.minKg ?? 0;
  const ok = { ...base, status: WeightStatus.OK, kg, kgText, message: code === 0 ? ScaleMessages.emptyPlate : ScaleMessages.status.ok };
  return minKg > 0 ? { ...ok, belowMin: kg < minKg } : ok;
}
function shiftPoint(text, places) {
  if (places === 0) return text;
  const sign = text.startsWith("-") ? "-" : "";
  const [whole = "", fraction = ""] = text.slice(sign.length).split(".");
  const digits = whole.padStart(places + 1, "0");
  const point = digits.length - places;
  return `${sign}${digits.slice(0, point)}.${digits.slice(point)}${fraction}`;
}
function state(status) {
  return { status, kg: null, kgText: null, message: ScaleMessages.status[status] };
}

// src/Protocol/Simulator/ScaleResponder.ts
var DEFAULT_KG = 1.5;
var GARBAGE = "?#~!@%";
var STATE_LABEL = {
  "unstable": "inst\xE1vel",
  "negative": "negativo",
  "overload": "sobrecarga",
  "not-ready": "n\xE3o pronta"
};
var Weight = class _Weight {
  constructor(units, decimals, digits, tooBig) {
    this.units = units;
    this.decimals = decimals;
    this.digits = digits;
    this.tooBig = tooBig;
  }
  units;
  decimals;
  digits;
  tooBig;
  /** Zero padded digits, no separator (`01250`). */
  int(width = this.digits) {
    const text = String(this.units).padStart(width, "0");
    if (text.length > width) throw this.tooBig();
    return text;
  }
  /** Zero padded with the separator (`01.250`). `width` counts digits only. */
  dec(separator = ".", width = this.digits) {
    const text = this.int(width);
    const cut2 = width - this.decimals;
    return this.decimals === 0 ? text : `${text.slice(0, cut2)}${separator}${text.slice(cut2)}`;
  }
  /** No padding (`1.250`). */
  plain(separator = ".") {
    this.int();
    return decimalText(this.units, this.decimals).replace(".", separator);
  }
  /** Another weight `units` away, for the lines of a moving scale. */
  plus(units) {
    return new _Weight(this.units + units, this.decimals, this.digits, this.tooBig);
  }
};
var STX2 = "";
var ETX2 = "";
var CR2 = "\r";
var CRLF = "\r\n";
var ESC = "\x1B";
var repeat = (render, times) => (w) => render(w).repeat(times);
var letters = (letter, count, wrap) => () => wrap(letter.repeat(count));
var moving = (line2, count) => (w) => Array.from({ length: count }, (_, i) => line2(w.plus(i))).join("");
var stxEtx2 = (field) => `${STX2}${field}${ETX2}`;
var B_FORMAT = (w) => stxEtx2(w.int());
var B_LETTERS = { unstable: letters("I", 5, stxEtx2), negative: letters("N", 5, stxEtx2), overload: letters("S", 5, stxEtx2) };
var b = (decimals, states = B_LETTERS) => ({ decimals, digits: 5, weight: B_FORMAT, states });
var toledo2090 = (flag) => (w) => `${CR2}${STX2} ${flag} ${w.int()}00000${CR2}`;
var toledo2090n = (flag) => (w) => `${STX2} ${flag} ${w.int()}000000${CR2}`;
var backtick = (w) => `\`${w.dec()}${CR2}`;
var urano = (mark, sign = " ") => (w) => `${ESC}B ${mark} PESO:${sign}${w.plain(",")}kg${ESC}E`;
var lucasTec = (gross, tare, net) => (w) => `${STX2}0000 000001 20/06/05 ${gross(w)} kg B  ${tare(w)} kg T  ${net(w)} kg L${CR2}`;
var plain = (w) => w.plain();
var lider = (status) => (w) => `${w.dec()} ${status}${STX2}`;
var mullerFormat = (w) => stxEtx2(`+${w.dec()}`);
var ramuzaLetters = (field) => () => stxEtx2(field);
var libratek = (status) => (w) => `${status},GS,+${w.dec()}kg${CRLF}`;
var wt1000 = (status) => (w) => `${status},${w.dec()},000.000,${w.dec()}${CRLF}`.repeat(2);
var wt3000 = (status) => (w) => `${status},NT,+${w.plain().padStart(7)}kg${CRLF}`.repeat(2);
var fm = (status, sign = "+") => (w) => `${status},GS,${sign}${w.plain().padStart(8)}  kg${CRLF}`;
var bcs21 = (prefix) => (w) => `${STX2}${prefix}${w.dec()}${CR2}`;
var precision = (status) => (w) => `${status}${w.int()}${CR2}`;
var wt27r = (status, sign = " ", field) => (w) => {
  const gross = field ?? w.int();
  return `${status}B,g ,B:${sign}${gross},T:000000,L:${sign}${gross}${CRLF}`;
};
var lenke = (status) => (w) => `${STX2}${w.int()}${status}${CR2}`;
var truTest = (mark) => (w) => `[${mark}${w.plain()}]`;
var siciliano = (sign) => (w) => `${STX2}SIC${sign}${w.dec()}kgB${ETX2}\0
`;
var trentin = (field) => (w) => `${STX2} ${field(w)}KG ${CRLF}`;
var marel = (field) => `${STX2}${"X".repeat(13)}${field.padStart(9)}`;
var FORMATS = {
  // inferred: the generic family reads a configured position, the Toledo B layout fits position 2/5
  none: b(3),
  generic: b(3),
  marte: b(3),
  filizola: b(3),
  toledo: b(3, { ...B_LETTERS, "not-ready": letters("C", 5, stxEtx2) }),
  digitron: b(2),
  magellan: b(3),
  // inferred: the 1st line is the tail of the previous answer, the 7 weight digits come after the flag
  "toledo-2090": {
    decimals: 3,
    digits: 7,
    weight: toledo2090(" "),
    states: { unstable: toledo2090("x"), negative: toledo2090("r"), overload: toledo2090("s") }
  },
  "toledo-2090n": {
    decimals: 3,
    digits: 6,
    weight: toledo2090n(" "),
    states: { unstable: toledo2090n("x"), negative: toledo2090n("r"), overload: toledo2090n("s") }
  },
  // inferred line layout: one line per measure, the session reads 5 and wants the last 3 equal
  "toledo-2180": { decimals: 3, digits: 5, weight: repeat(backtick, 5), states: { unstable: moving(backtick, 5), negative: repeat((w) => `\`-${w.dec(".", 4)}${CR2}`, 5) } },
  "toledo-ti420": { decimals: 3, digits: 5, weight: repeat(backtick, 5), states: { unstable: moving(backtick, 5), negative: repeat((w) => `\`-${w.dec(".", 4)}${CR2}`, 5) } },
  urano: { decimals: 2, digits: 6, weight: urano("*"), states: { unstable: urano(" "), negative: urano("*", "-") } },
  "urano-udc": { decimals: 2, digits: 6, weight: urano("*"), states: { unstable: urano(" "), negative: urano("*", "-") } },
  // the ticket line of the doc, repeated: the session reads 4 and wants the last 3 equal
  lucastec: {
    decimals: 2,
    digits: 6,
    weight: repeat(lucasTec(plain, () => "0.00", plain), 4),
    states: {
      unstable: moving(lucasTec(plain, () => "0.00", plain), 4),
      // tare above the gross weight
      negative: repeat(lucasTec(plain, (w) => w.plus(100).plain(), () => "0.00"), 4)
    }
  },
  // inferred: TAB L SP weight kg CR
  magna: { decimals: 3, digits: 6, weight: (w) => `	L ${w.plain()}kg${CR2}`, states: { negative: () => `	L NNNNkg${CR2}` } },
  "digitron-ul": {
    decimals: 1,
    digits: 5,
    weight: (w) => `E${w.dec()}`,
    states: { unstable: () => "EIIII", negative: () => "ENNNN", overload: () => "ESSSS" }
  },
  // inferred: USE-CB2 without a line end, the letters fill the weight field
  "urano-pop": {
    decimals: 3,
    digits: 5,
    weight: (w) => `PESO L:${w.plain(",").padStart(7)}kg`,
    states: { unstable: () => "PESO L:  IIIIIkg", negative: () => "PESO L:  NNNNNkg" }
  },
  lider: { decimals: 3, digits: 5, weight: lider("E"), states: { unstable: lider("I") } },
  rinnert: { decimals: 3, digits: 5, weight: mullerFormat, states: B_LETTERS },
  muller: { decimals: 3, digits: 5, weight: mullerFormat, states: { unstable: B_LETTERS.unstable } },
  saturno: {
    decimals: 3,
    digits: 6,
    weight: (w) => `${w.dec(",")}E${CRLF}`,
    // O = oscillating: the scale sends the weight with it
    states: { unstable: (w) => `${w.dec(",")}O${CRLF}`, negative: (w) => `-${w.dec(",", 5)}E${CRLF}`, overload: () => `SSSSSSS${CRLF}` }
  },
  afts: {
    decimals: 3,
    digits: 6,
    weight: (w) => stxEtx2([...w.dec()].reverse().join("")),
    states: { unstable: letters("I", 7, stxEtx2), negative: letters("N", 7, stxEtx2), overload: letters("S", 7, stxEtx2) }
  },
  libratek: { decimals: 3, digits: 7, weight: libratek("ST"), states: { unstable: libratek("US"), overload: libratek("OL") } },
  // inferred: only the cut at chars 4–10 is known
  micheletti: { decimals: 3, digits: 6, weight: (w) => stxEtx2(`AB${w.dec()}`), states: {} },
  // inferred: only the cut at chars 5–10 is known
  alfa: {
    decimals: 2,
    digits: 6,
    weight: (w) => stxEtx2(`ABC${w.int()}`),
    states: { unstable: letters("I", 9, stxEtx2), negative: letters("N", 9, stxEtx2), overload: letters("S", 9, stxEtx2) }
  },
  // the raw integer, the app sets the divisor. Checksum byte inferred (0)
  "toledo-9091": { decimals: 3, digits: 6, weight: (w) => `${STX2}"  ${w.int()}000000${CR2}\0`, states: {} },
  "weightech-wt1000": { decimals: 3, digits: 6, weight: wt1000("0"), states: { unstable: wt1000("1") } },
  // inferred: only the 9 chars at 14 after the STX are known
  "marel-cg62xl": {
    decimals: 3,
    digits: 8,
    weight: (w) => marel(w.plain()),
    states: { unstable: () => marel("IIIIIIIII"), negative: () => marel("NNNNNNNNN"), overload: () => marel("SSSSSSSSS") }
  },
  "weightech-wt3000-abs": { decimals: 3, digits: 6, weight: wt3000("ST"), states: { unstable: wt3000("US") } },
  "toledo-bcs21": { decimals: 3, digits: 6, weight: bcs21("S+"), states: { unstable: bcs21("D+"), negative: bcs21("S-") } },
  // inferred: the status of a stable weight is any letter out of the table
  precision: {
    decimals: 3,
    digits: 6,
    weight: precision("B"),
    states: { unstable: precision("A"), negative: precision("H"), "not-ready": precision("G") }
  },
  "libratek-wt3000ir": {
    decimals: 3,
    digits: 7,
    weight: fm("ST"),
    states: { unstable: fm("US"), negative: fm("OL", "-"), overload: fm("OL") }
  },
  "weightech-wt27r-eth": {
    decimals: 3,
    digits: 6,
    weight: wt27r("E"),
    states: { unstable: wt27r("I"), negative: wt27r("E", "-"), overload: wt27r("E", " ", "999999") }
  },
  // inferred: the byte before the CR is not documented
  capital: { decimals: 3, digits: 6, weight: (w) => `E${w.plain().padStart(7)}X${CR2}`, states: {} },
  // inferred: the status of a stable weight is any pair out of MP and MN
  "lenke-lk2500": { decimals: 3, digits: 7, weight: lenke("XX"), states: { unstable: lenke("MP"), negative: lenke("MN") } },
  "weigh-tru-test": { decimals: 1, digits: 6, weight: truTest(""), states: { unstable: truTest("U") } },
  // checksum byte inferred (0)
  siciliano: { decimals: 3, digits: 5, weight: siciliano(" "), states: { negative: siciliano("-") } },
  trentin: {
    decimals: 3,
    digits: 6,
    weight: trentin((w) => w.dec()),
    states: { overload: trentin(() => "OOOOOOO"), "not-ready": trentin(() => "MMMMMMM") }
  },
  "weightech-wt3000ir-abs": {
    decimals: 2,
    digits: 7,
    weight: fm("ST"),
    states: { unstable: fm("US"), negative: fm("OL", "-"), overload: fm("OL") }
  },
  ramuza: {
    decimals: 3,
    digits: 6,
    weight: (w) => stxEtx2(`+${w.dec(",")}`),
    states: {
      unstable: ramuzaLetters("+III,III"),
      negative: ramuzaLetters("-III,III"),
      overload: ramuzaLetters("+SSS,SSS"),
      "not-ready": ramuzaLetters("CCCCC")
    }
  }
};
var toBytes = (text) => Uint8Array.from(text, (c) => c.charCodeAt(0));
var kgLabel = (kg) => String(kg).replace(".", ",");
var ScaleResponder = class _ScaleResponder {
  constructor(info, format) {
    this.info = info;
    this.format = format;
  }
  info;
  format;
  static for(model) {
    const info = ScaleModels[model];
    if (info === void 0) throw new ScaleConfigException({ reason: `O modelo ${String(model)} n\xE3o existe.` });
    return new _ScaleResponder(info, FORMATS[model]);
  }
  /** States this model's format has. */
  get states() {
    return Object.keys(this.format.states);
  }
  /** The answer bytes. Empty = silence. A state the format lacks is `NOT_SUPPORTED`, a weight it cannot show is `INVALID_CONFIG`. */
  respond(scenario) {
    if ("silent" in scenario) return new Uint8Array(0);
    if ("garbage" in scenario) return toBytes(GARBAGE);
    if ("state" in scenario) {
      const render = this.format.states[scenario.state];
      if (render === void 0) {
        throw new ScaleNotSupportedException({ model: this.info.label, feature: `o estado ${STATE_LABEL[scenario.state]} no simulador` });
      }
      return toBytes(render(this.weight(scenario.kg ?? DEFAULT_KG)));
    }
    const full = toBytes(this.format.weight(this.weight(scenario.kg ?? DEFAULT_KG)));
    return "partial" in scenario ? full.slice(0, Math.floor(full.length / 2)) : full;
  }
  weight(kg) {
    if (!Number.isFinite(kg) || kg < 0) throw new ScaleConfigException({ reason: "O peso do simulador precisa ser um n\xFAmero a partir de zero." });
    const { decimals, digits } = this.format;
    const scaled = kg * 10 ** decimals;
    const units = Math.round(scaled);
    const tooBig = () => new ScaleConfigException({
      reason: `A balan\xE7a ${this.info.label} n\xE3o mostra ${kgLabel(kg)} kg. Ela mostra at\xE9 ${decimals} casas e ${digits} d\xEDgitos.`
    });
    if (Math.abs(scaled - units) > 1e-6) throw tooBig();
    return new Weight(units, decimals, digits, tooBig);
  }
};

// src/Protocol/Fixes/Fix01CompleteFrame.ts
var NOT_A_FRAME = { code: -9, kgText: null };
function knowsFrameEnd(protocol) {
  return protocol.frame !== ScaleProtocolBase.prototype.frame;
}
function interpretIncomplete(protocol, raw) {
  return protocol.fixes.has("FIX-01") && knowsFrameEnd(protocol) ? NOT_A_FRAME : protocol.interpret(raw);
}

// src/Protocol/Simulator/Probe.ts
function probeModels(raw, options = {}) {
  if (raw.length === 0) return [];
  const at = Date.now();
  return listModels().map(({ model }) => {
    const protocol = createProtocol(model, { profile: options.profile });
    const frame = protocol.frame(raw)?.frame;
    const interpretation = frame === void 0 ? interpretIncomplete(protocol, raw) : protocol.interpret(frame);
    return { model, reading: toReading(interpretation, frame ?? raw, true, at, { fixes: protocol.fixes }) };
  }).filter(({ reading }) => reading.status === WeightStatus.OK).sort((a, b2) => Number(b2.reading.kg !== 0) - Number(a.reading.kg !== 0));
}

// src/Adapters/OptionalDeps.ts
var loaded = /* @__PURE__ */ new Map();
var isMissing = (error, pkg) => {
  const { code, message } = error ?? {};
  const text = String(message);
  const notFound = code === "ERR_MODULE_NOT_FOUND" || code === "MODULE_NOT_FOUND" || /Cannot find (package|module)|Could not resolve|Failed to resolve/.test(text);
  return notFound && (text.includes(`'${pkg}'`) || text.includes(`"${pkg}"`));
};
var OptionalDeps = {
  /** `injected` (from `bridge.deps`) wins and skips the import. A namespace with `default` is unwrapped, like the import. */
  async load(pkg, feature, injected) {
    if (injected !== void 0) return injected?.default ?? injected;
    let pending = loaded.get(pkg);
    if (!pending) {
      const specifier = pkg;
      pending = import(specifier).then((mod) => mod.default ?? mod);
      loaded.set(pkg, pending);
      pending.catch(() => loaded.delete(pkg));
    }
    try {
      return await pending;
    } catch (error) {
      if (isMissing(error, pkg)) throw new ScaleDependencyException({ pkg, feature }, error);
      const reason = error instanceof Error ? error.message : String(error);
      throw new ScaleDependencyException({ pkg, feature, reason }, error, "DEPENDENCY_LOAD_FAILED");
    }
  }
};

// src/Adapters/Serial/SerialTransport.ts
var BUSY = /access denied|ebusy|resource busy|locked|in use/i;
var call = (run) => new Promise((resolve, reject) => run((error) => error ? reject(error) : resolve()));
var SerialTransport = class {
  constructor(id, path, settings, injected) {
    this.id = id;
    this.path = path;
    this.settings = settings;
    this.injected = injected;
  }
  id;
  path;
  settings;
  injected;
  port = null;
  listeners = /* @__PURE__ */ new Set();
  get isOpen() {
    return this.port?.isOpen ?? false;
  }
  async open() {
    if (this.isOpen) return;
    const mod = await OptionalDeps.load("serialport", "a porta serial", this.injected);
    if (typeof mod.SerialPort !== "function") {
      throw new ScalePortException("PORT_NOT_FOUND", { port: this.id }, new TypeError("serialport sem a classe SerialPort"));
    }
    const { baudRate, dataBits, parity, stopBits, handshake } = this.settings;
    const port = new mod.SerialPort({
      path: this.path,
      baudRate,
      dataBits,
      parity,
      stopBits,
      rtscts: handshake === "rts-cts",
      xon: handshake === "xon-xoff",
      xoff: handshake === "xon-xoff",
      autoOpen: false
    });
    port.on("data", (chunk) => this.listeners.forEach((listener) => listener(new Uint8Array(chunk))));
    port.on("error", () => {
    });
    try {
      await call((done) => port.open(done));
    } catch (error) {
      throw this.openError(error);
    }
    this.port = port;
    if (handshake === "dtr-dsr") {
      await call((done) => port.set({ dtr: true }, done)).catch(async (error) => {
        await this.close();
        throw this.openError(error);
      });
    }
  }
  async write(bytes) {
    const port = this.openPort();
    port.write(bytes);
    await call((done) => port.drain(done));
  }
  onData(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
  async flush() {
    const port = this.openPort();
    await call((done) => port.flush(done));
  }
  async close() {
    const port = this.port;
    this.port = null;
    if (port?.isOpen) await call((done) => port.close(done));
  }
  openPort() {
    if (!this.port?.isOpen) throw new ScalePortException("PORT_CLOSED", { port: this.id });
    return this.port;
  }
  openError(error) {
    const text = error instanceof Error ? error.message : String(error);
    const code = BUSY.test(text) ? "PORT_BUSY" : "PORT_NOT_FOUND";
    return new ScalePortException(code, { port: this.id }, error);
  }
};

// src/Adapters/Simulator/SimulatorTransport.ts
var STX3 = 2;
var ETX3 = 3;
var ACK = 6;
var CONTINUOUS_EVERY_MS = 100;
var SimulatorTransport = class {
  constructor(model, options = {}) {
    this.model = model;
    this.responder = ScaleResponder.for(model);
    this.id = options.id ?? `SIM:${model}`;
    this.split = options.split ?? 1;
    this.delayMs = options.delayMs ?? 0;
    if (options.scenario !== void 0) this.setScenario(options.scenario);
  }
  model;
  id;
  split;
  delayMs;
  scenario = { kg: 1 };
  responder;
  connected = false;
  /** Bumped on close: an answer still on its way from before is dropped. */
  generation = 0;
  continuousTimer;
  listeners = /* @__PURE__ */ new Set();
  get isOpen() {
    return this.connected;
  }
  /** Takes effect on the next answer. A state the model lacks throws here, not at the reading. */
  setScenario(scenario) {
    this.responder.respond(scenario);
    this.scenario = scenario;
  }
  async open() {
    if (this.connected) return;
    this.connected = true;
    if (ScaleModels[this.model].continuous) this.continuousTimer = setInterval(() => this.answer(this.responder.respond(this.scenario)), CONTINUOUS_EVERY_MS);
  }
  async write(bytes) {
    if (!this.connected) throw new ScalePortException("PORT_CLOSED", { port: this.id });
    const request = ScaleModels[this.model].request;
    if (request.length > 0 && bytes.length === request.length && bytes.every((byte, i) => byte === request[i])) {
      this.answer(this.responder.respond(this.scenario));
    } else if (this.isPriceRequest(bytes)) {
      this.answer(Uint8Array.of(ACK));
    }
  }
  onData(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
  async flush() {
  }
  async close() {
    this.connected = false;
    this.generation++;
    clearInterval(this.continuousTimer);
  }
  isPriceRequest(bytes) {
    return ScaleModels[this.model].features.pricePerKg && bytes[0] === STX3 && bytes.at(-1) === ETX3;
  }
  /** After `delayMs`, in `split` pieces, each one in its own tick like a real port. */
  answer(bytes) {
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
};

// src/Adapters/Tcp/TcpTransport.ts
var import_node_net = require("net");
var TcpTransport = class {
  constructor(id, host, tcpPort, connectMs) {
    this.id = id;
    this.host = host;
    this.tcpPort = tcpPort;
    this.connectMs = connectMs;
  }
  id;
  host;
  tcpPort;
  connectMs;
  socket = null;
  listeners = /* @__PURE__ */ new Set();
  get isOpen() {
    return this.socket !== null && !this.socket.destroyed && this.socket.readyState === "open";
  }
  async open() {
    if (this.isOpen) return;
    const socket = new import_node_net.Socket();
    socket.setNoDelay(true);
    socket.on("data", (chunk) => this.listeners.forEach((listener) => listener(new Uint8Array(chunk))));
    await new Promise((resolve, reject) => {
      const fail = (cause) => {
        socket.destroy();
        reject(new ScalePortException("PORT_NOT_FOUND", { port: this.id }, cause));
      };
      const timer = setTimeout(() => fail(new Error(`sem conex\xE3o em ${this.connectMs} ms`)), this.connectMs);
      socket.once("error", (error) => {
        clearTimeout(timer);
        fail(error);
      });
      socket.connect(this.tcpPort, this.host, () => {
        clearTimeout(timer);
        socket.removeAllListeners("error");
        socket.on("error", () => {
        });
        resolve();
      });
    });
    socket.setKeepAlive(true);
    this.socket = socket;
  }
  async write(bytes) {
    const socket = this.socket;
    if (!socket || !this.isOpen) throw new ScalePortException("PORT_CLOSED", { port: this.id });
    await new Promise((resolve, reject) => socket.write(bytes, (error) => error ? reject(error) : resolve()));
  }
  onData(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
  /** TCP has no buffer to drop here, the session clears what it already got. */
  async flush() {
  }
  async close() {
    const socket = this.socket;
    this.socket = null;
    if (!socket || socket.destroyed) return;
    await new Promise((resolve) => socket.end(resolve));
    socket.destroy();
  }
};

// src/Adapters/PortResolver.ts
var invalid = (port) => new ScalePortException("PORT_INVALID", { port });
function parseTcp(port, rest) {
  const ipv6 = /^\[([^\]]+)\]:(\d+)$/.exec(rest);
  const plain2 = /^([^:[\]]+):(\d+)$/.exec(rest);
  const match = ipv6 ?? plain2;
  const tcpPort = Number(match?.[2]);
  if (!match || tcpPort < 1 || tcpPort > 65535) throw invalid(port);
  const host = match[1].toLowerCase();
  const hostPart = ipv6 ? `[${host}]` : host;
  return { kind: "tcp", path: `${hostPart}:${tcpPort}`, id: `TCP:${hostPart}:${tcpPort}`, host, tcpPort };
}
var PortResolver = {
  resolve(input) {
    const port = input.trim();
    const upper = port.toUpperCase();
    const com = /^(?:\\\\\.\\)?(COM\d+)$/.exec(upper);
    if (com) return { kind: "serial", path: port.startsWith("\\") ? `\\\\.\\${com[1]}` : com[1], id: com[1] };
    if (/^\/dev\/\S+$/.test(port)) return { kind: "serial", path: port, id: port };
    if (upper.startsWith("TCP:")) return parseTcp(port, port.slice(4));
    const model = upper.startsWith("SIM:") ? port.slice(4).trim().toLowerCase() : "";
    if (Object.hasOwn(ScaleModels, model)) return { kind: "sim", path: model, id: `SIM:${model}` };
    throw invalid(port);
  }
};

// src/Facade/BridgeValidator.ts
var BAUD_RATES = [1200, 2400, 4800, 9600, 19200, 38400, 57600, 115200];
var DATA_BITS = [7, 8];
var PARITIES = ["none", "even", "odd", "mark", "space"];
var STOP_BITS = [1, 1.5, 2];
var HANDSHAKES = ["none", "xon-xoff", "rts-cts", "dtr-dsr"];
var PROFILES = ["compat", "recommended"];
var DIVISORS = [1, 10, 100, 1e3, 1e4];
var DEFAULT_TIMEOUTS = { readMs: 1e3, connectMs: 3e3 };
var isPositiveInteger = (value) => Number.isInteger(value) && value > 0;
function parseBridge(bridge) {
  const problems = [];
  const check = (ok, problem) => ok || problems.push(problem);
  const info = Object.hasOwn(ScaleModels, bridge.model) ? ScaleModels[bridge.model] : void 0;
  check(info !== void 0, `O modelo ${String(bridge.model)} n\xE3o existe.`);
  check(bridge.transport !== void 0 || typeof bridge.port === "string" && bridge.port.trim() !== "", "Informe a porta da balan\xE7a.");
  const defaults = info?.serialDefaults;
  const serial = {
    baudRate: defaults?.baudRate ?? 9600,
    dataBits: defaults?.dataBits ?? 8,
    parity: defaults?.parity ?? "none",
    stopBits: defaults?.stopBits ?? 1,
    handshake: defaults?.flowControl ?? "none",
    ...bridge.serial
  };
  check(BAUD_RATES.includes(serial.baudRate), `A velocidade ${serial.baudRate} n\xE3o vale. Use uma destas: ${BAUD_RATES.join(", ")}.`);
  check(DATA_BITS.includes(serial.dataBits), "Os bits de dados t\xEAm que ser 7 ou 8.");
  check(PARITIES.includes(serial.parity), `A paridade ${serial.parity} n\xE3o vale.`);
  check(STOP_BITS.includes(serial.stopBits), "O bit de parada tem que ser 1, 1.5 ou 2.");
  check(HANDSHAKES.includes(serial.handshake), `O controle de fluxo ${serial.handshake} n\xE3o vale.`);
  const profile = bridge.profile ?? DEFAULT_PROFILE;
  check(PROFILES.includes(profile), `O perfil ${profile} n\xE3o existe. Use compat ou recommended.`);
  const timeouts = { ...DEFAULT_TIMEOUTS, ...bridge.timeouts };
  check(isPositiveInteger(timeouts.readMs) && isPositiveInteger(timeouts.connectMs), "Os tempos t\xEAm que ser em milissegundos, maiores que zero.");
  const divisor = bridge.divisor ?? 1;
  check(DIVISORS.includes(divisor), `O divisor tem que ser um destes: ${DIVISORS.join(", ")}.`);
  const minKg = bridge.minKg ?? 0;
  check(Number.isFinite(minKg) && minKg >= 0, "O peso m\xEDnimo n\xE3o pode ser negativo.");
  if (problems.length > 0) throw new ScaleConfigException({ reason: problems.join(" ") });
  return {
    model: bridge.model,
    info,
    port: bridge.transport === void 0 ? PortResolver.resolve(bridge.port) : null,
    transport: bridge.transport,
    serial,
    profile,
    fixes: bridge.fixes,
    timeouts,
    divisor,
    position: bridge.position,
    minKg,
    logger: bridge.logger,
    deps: bridge.deps ?? {}
  };
}

// src/Adapters/PortQueue.ts
var KEY = /* @__PURE__ */ Symbol.for("cq-scale.port-queues");
var store = globalThis;
var queues = store[KEY] ??= /* @__PURE__ */ new Map();
var PortQueue = {
  /** Runs `task` after every job queued before it on `id`. Aborting while waiting rejects with `CANCELLED` and skips the task. */
  run(id, task, signal) {
    const previous = queues.get(id) ?? Promise.resolve();
    let release;
    const gate = new Promise((resolve) => release = resolve);
    const tail = previous.then(() => gate);
    queues.set(id, tail);
    void tail.then(() => {
      if (queues.get(id) === tail) queues.delete(id);
    });
    return new Promise((resolve, reject) => {
      const onAbort = () => {
        release();
        reject(new ScaleCancelledException({}, signal?.reason));
      };
      if (signal?.aborted) return onAbort();
      signal?.addEventListener("abort", onAbort, { once: true });
      void previous.then(async () => {
        if (signal?.aborted) return;
        signal?.removeEventListener("abort", onAbort);
        try {
          resolve(await task());
        } catch (error) {
          reject(error);
        } finally {
          release();
        }
      });
    });
  }
};

// src/Facade/StablePolicy.ts
var SILENCES_TO_GIVE_UP = 2;
var StablePolicy = class {
  constructor(samples) {
    this.samples = samples;
  }
  samples;
  sameInARow = 0;
  lastKgText = null;
  silencesInARow = 0;
  /** `true` = stop and hand this reading to the app. */
  shouldStop(reading) {
    this.silencesInARow = reading.status === "no-response" ? this.silencesInARow + 1 : 0;
    if (reading.status === "negative" || reading.status === "overload") return true;
    if (this.silencesInARow >= SILENCES_TO_GIVE_UP) return true;
    if (reading.status !== "ok" || reading.kg === 0) {
      this.sameInARow = 0;
      this.lastKgText = null;
      return false;
    }
    this.sameInARow = reading.kgText === this.lastKgText ? this.sameInARow + 1 : 1;
    this.lastKgText = reading.kgText;
    return this.sameInARow >= this.samples;
  }
};

// src/Facade/ScaleSession.ts
var BUFFER_LIMIT = 4096;
var IDLE_GAP_MS = 100;
var LINES_THAT_MUST_MATCH = 3;
var NOTHING = new Uint8Array(0);
var NO_ANSWER = { code: -9, kgText: null };
var ACK2 = 6;
var DEFAULT_SAMPLES = 2;
var DEFAULT_STABLE_TIMEOUT_MS = 8e3;
var DEFAULT_WATCH_INTERVAL_MS = 300;
var concat = (parts) => Uint8Array.from(parts.flatMap((part) => [...part]));
var toHex = (bytes) => Array.from(bytes, (b2) => b2.toString(16).padStart(2, "0").toUpperCase()).join(" ");
var linesPerReading = (reads) => Number(/^lines:(\d+)$/.exec(reads)?.[1] ?? 1);
var nextTurn = (signal) => new Promise((resolve, reject) => {
  if (signal.aborted) return reject(new ScaleCancelledException({}, signal.reason));
  const onAbort = () => {
    clearTimeout(timer);
    reject(new ScaleCancelledException({}, signal.reason));
  };
  const timer = setTimeout(() => {
    signal.removeEventListener("abort", onAbort);
    resolve();
  }, 0);
  signal.addEventListener("abort", onAbort, { once: true });
});
var checkPositiveInteger = (value, what) => {
  if (!Number.isInteger(value) || value <= 0) throw new ScaleConfigException({ reason: `${what} tem que ser um n\xFAmero inteiro maior que zero.` });
};
var ScaleSession = class {
  constructor(config, transport) {
    this.config = config;
    this.transport = transport;
    this.protocol = createProtocol(config.model, { position: config.position, profile: config.profile, fixes: config.fixes });
    this.knowsFrameEnd = knowsFrameEnd(this.protocol);
  }
  config;
  transport;
  protocol;
  /** Waits for a complete frame only when the model says where it ends. */
  knowsFrameEnd;
  buffer = NOTHING;
  lastByteAt = 0;
  onBytes = null;
  opening = null;
  lastReading = null;
  stopListening = null;
  /** What `close()` cancels: reads, `readStable` and monitors running on this session. */
  cancelOnClose = /* @__PURE__ */ new Set();
  /** The simulated scale behind a `SIM:<model>` port (or a `SimulatorTransport` in `bridge.transport`), to change its scenario. `null` otherwise. */
  get simulator() {
    return this.transport instanceof SimulatorTransport ? this.transport : null;
  }
  /** Opens the port and drops what was waiting in it. Calling it again with the port open does nothing. */
  open() {
    this.stopListening ??= this.transport.onData((bytes) => this.receive(bytes));
    if (this.transport.isOpen) return Promise.resolve();
    this.opening ??= this.openNow().finally(() => this.opening = null);
    return this.opening;
  }
  /** One request, one frame. A failed reading comes back as `no-response` or `invalid`, never as an error. */
  read(options = {}) {
    return this.untilClose(options.signal, (signal) => PortQueue.run(this.transport.id, () => this.readNow(signal), signal));
  }
  /** Reads until the weight settles (see `StablePolicy`), the time runs out or `signal` aborts (`CANCELLED`). */
  async readStable(options = {}) {
    const { samples = DEFAULT_SAMPLES, timeoutMs = DEFAULT_STABLE_TIMEOUT_MS, signal } = options;
    checkPositiveInteger(samples, "O n\xFAmero de leituras iguais");
    checkPositiveInteger(timeoutMs, "O tempo da leitura est\xE1vel");
    const policy = new StablePolicy(samples);
    const deadline = Date.now() + timeoutMs;
    return this.untilClose(signal, async (linked) => {
      for (; ; ) {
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
  watch(onReading, options = {}) {
    const { intervalMs = DEFAULT_WATCH_INTERVAL_MS } = options;
    checkPositiveInteger(intervalMs, "O intervalo do monitor");
    const controller = new AbortController();
    const { signal } = controller;
    const pauseMs = this.config.info.continuous ? 0 : intervalMs;
    let timer;
    const stop = () => {
      controller.abort();
      clearTimeout(timer);
      this.cancelOnClose.delete(stop);
    };
    this.cancelOnClose.add(stop);
    const tick2 = async () => {
      let pause = pauseMs;
      try {
        const reading = await this.read({ signal });
        if (signal.aborted) return;
        this.notify(onReading, reading);
      } catch (error) {
        if (signal.aborted) return;
        this.log("warn", "watch.error", { code: error?.code });
        pause = intervalMs;
      }
      if (!signal.aborted) timer = setTimeout(tick2, pause);
    };
    void tick2();
    return stop;
  }
  /** Shows the price on the scale display (Toledo and Ramuza). `true` only when the answer is exactly ACK in time. */
  async sendPricePerKg(price, options = {}) {
    const command = this.protocol.pricePerKgRequest(price);
    return this.untilClose(
      options.signal,
      (signal) => PortQueue.run(
        this.transport.id,
        async () => {
          await this.open();
          await this.purge();
          await this.write(command);
          await this.waitBytes(0, true, signal, (now) => this.buffer.length > 0 && now - this.lastByteAt >= IDLE_GAP_MS);
          const answer = this.takeBuffer();
          this.log("info", "price.done", { hex: toHex(answer) });
          return answer.length === 1 && answer[0] === ACK2;
        },
        signal
      )
    );
  }
  /** Toggles the tare (Self-Checkout). No purge and no answer read. */
  async tare() {
    return this.sendCommand(this.protocol.tareRequest());
  }
  /** Zeroes the scale (Self-Checkout). No purge and no answer read. */
  async zero() {
    return this.sendCommand(this.protocol.zeroRequest());
  }
  /** Toggles the display (Self-Checkout). No purge and no answer read. */
  async display() {
    return this.sendCommand(this.protocol.displayRequest());
  }
  /** Closes the port and cancels (`CANCELLED`) what is running on this session, monitors included. */
  async close() {
    this.cancelOnClose.forEach((cancel) => cancel());
    await this.opening?.catch(() => {
    });
    this.stopListening?.();
    this.stopListening = null;
    this.buffer = NOTHING;
    await this.transport.close();
  }
  status() {
    return {
      open: this.transport.isOpen,
      alive: this.lastReading?.alive ?? false,
      lastReadingAt: this.lastReading?.at ?? null,
      port: this.transport.id,
      model: this.config.model
    };
  }
  async openNow() {
    await this.transport.open();
    await this.purge();
  }
  async readNow(signal) {
    const { info } = this.config;
    await this.open();
    if (signal?.aborted) throw new ScaleCancelledException({}, signal.reason);
    const request = info.continuous ? NOTHING : this.protocol.request();
    this.log("debug", "read.start", { port: this.transport.id, model: info.model, hex: toHex(request) });
    if (info.purge) await this.purge();
    if (!info.continuous) await this.write(request);
    const reading = await this.collect(signal);
    this.lastReading = reading;
    this.log("info", "read.done", { status: reading.status, hex: toHex(reading.raw) });
    return reading;
  }
  /** Runs `run` with a signal that aborts on `signal` or on `close()`. */
  async untilClose(signal, run) {
    const controller = new AbortController();
    const cancel = () => controller.abort(signal?.reason);
    if (signal?.aborted) cancel();
    signal?.addEventListener("abort", cancel, { once: true });
    this.cancelOnClose.add(cancel);
    try {
      return await run(controller.signal);
    } finally {
      signal?.removeEventListener("abort", cancel);
      this.cancelOnClose.delete(cancel);
    }
  }
  sendCommand(command) {
    return PortQueue.run(this.transport.id, async () => {
      await this.open();
      await this.write(command);
    });
  }
  // handshake sem sinal da balança (CTS baixo, XOFF) seguraria a escrita e a fila para sempre: desiste em readMs
  async write(bytes) {
    let timer;
    const giveUp = new Promise((resolve) => timer = setTimeout(resolve, this.config.timeouts.readMs));
    try {
      await Promise.race([this.transport.write(bytes), giveUp]);
    } finally {
      clearTimeout(timer);
    }
  }
  async purge() {
    await this.transport.flush();
    this.buffer = NOTHING;
  }
  receive(bytes) {
    const joined = concat([this.buffer, bytes]);
    this.buffer = joined.length > BUFFER_LIMIT ? joined.slice(-BUFFER_LIMIT) : joined;
    this.lastByteAt = Date.now();
    this.onBytes?.();
  }
  /** Waits until the frame (or the N lines) is complete or `readMs` runs out. */
  async collect(signal) {
    const lines2 = linesPerReading(this.config.info.reads);
    const frames = [];
    await this.waitBytes(this.config.info.waitAfterRequestMs, !this.knowsFrameEnd, signal, (now) => {
      this.takeFrames(frames, lines2, now);
      return frames.length >= lines2;
    });
    return this.finish(frames, lines2);
  }
  /**
   * Resolves when `ready` says so or `readMs` (counted after `delayMs`) runs out. `idle` also checks again
   * `IDLE_GAP_MS` after the last byte, for answers with no known end.
   */
  waitBytes(delayMs, idle, signal, ready) {
    const earliest = Date.now() + delayMs;
    const deadline = earliest + this.config.timeouts.readMs;
    return new Promise((resolve, reject) => {
      let timer;
      const done = () => {
        clearTimeout(timer);
        this.onBytes = null;
        signal?.removeEventListener("abort", onAbort);
      };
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
      const schedule = (ms) => {
        clearTimeout(timer);
        timer = setTimeout(check, Math.max(ms, 0));
      };
      if (signal?.aborted) return onAbort();
      signal?.addEventListener("abort", onAbort, { once: true });
      this.onBytes = check;
      check();
    });
  }
  takeFrames(frames, lines2, now) {
    if (!this.knowsFrameEnd) {
      if (this.buffer.length > 0 && now - this.lastByteAt >= IDLE_GAP_MS) frames.push(this.takeBuffer());
      return;
    }
    while (frames.length < lines2) {
      const split = this.protocol.frame(this.buffer);
      if (split === null) return;
      frames.push(split.frame);
      this.buffer = split.rest;
    }
  }
  finish(frames, lines2) {
    const options = { divisor: this.config.divisor, minKg: this.config.minKg, fixes: this.protocol.fixes };
    if (frames.length >= lines2) return toReading(this.interpretLines(frames), concat(frames), true, Date.now(), options);
    const raw = concat([...frames, this.takeBuffer()]);
    if (raw.length === 0) return toReading(NO_ANSWER, raw, false, Date.now(), options);
    return toReading(lines2 > 1 ? NO_ANSWER : interpretIncomplete(this.protocol, raw), raw, true, Date.now(), options);
  }
  interpretLines(frames) {
    const results = frames.map((frame) => this.protocol.interpret(frame));
    const last = results.at(-1);
    if (results.length === 1) return last;
    const failed = results.find((result) => result.error !== void 0);
    if (failed !== void 0) return failed;
    const matching = results.slice(-LINES_THAT_MUST_MATCH);
    return matching.every((result) => result.code === last.code) ? last : { code: -1, kgText: null };
  }
  takeBuffer() {
    const taken = this.buffer;
    this.buffer = NOTHING;
    return taken;
  }
  // callback do app que lança não pode parar o monitor
  notify(onReading, reading) {
    try {
      onReading(reading);
    } catch (error) {
      this.log("warn", "watch.callback", { error: error instanceof Error ? error.message : String(error) });
    }
  }
  // logger do app que lança não pode derrubar a leitura
  log(level, msg, data) {
    try {
      this.config.logger?.(level, msg, data);
    } catch {
    }
  }
};

// src/Facade/ScaleLib.ts
var ScaleLib = {
  make(bridge) {
    const config = parseBridge(bridge);
    return new ScaleSession(config, createTransport(config));
  },
  /** Every model in ordinal order, for a select. */
  models() {
    return listModels();
  },
  /** Serial ports the system sees. Never opens one: opening would take the port from another program. */
  async listPorts(options = {}) {
    const mod = await OptionalDeps.load("serialport", "a lista de portas", options.deps?.serialport);
    const list = mod.SerialPort?.list;
    if (typeof list !== "function") {
      throw new ScaleDependencyException({ pkg: "serialport", feature: "a lista de portas", reason: "SerialPort.list n\xE3o existe" }, void 0, "DEPENDENCY_LOAD_FAILED");
    }
    const ports = await list.call(mod.SerialPort);
    return ports.map(({ path, manufacturer, vendorId, productId, friendlyName }) => ({ path, manufacturer, vendorId, productId, friendlyName }));
  }
};
function createTransport(config) {
  const { port } = config;
  if (port === null) return config.transport;
  switch (port.kind) {
    case "serial":
      return new SerialTransport(port.id, port.path, config.serial, config.deps.serialport);
    case "tcp":
      return new TcpTransport(port.id, port.host, port.tcpPort, config.timeouts.connectMs);
    case "sim":
      return new SimulatorTransport(port.path, { id: port.id });
  }
}

// src/Adapters/Memory/MemoryTransport.ts
var MemoryTransport = class {
  constructor(answers = [], id = "MEMORY") {
    this.id = id;
    this.answers = [...answers];
  }
  id;
  written = [];
  openCount = 0;
  connected = false;
  answers;
  listeners = /* @__PURE__ */ new Set();
  get isOpen() {
    return this.connected;
  }
  async open() {
    if (!this.connected) this.openCount++;
    this.connected = true;
  }
  async write(bytes) {
    if (!this.connected) throw new ScalePortException("PORT_CLOSED", { port: this.id });
    this.written.push(Uint8Array.from(bytes));
    const answer = this.answers.shift() ?? null;
    if (answer === null) return;
    const chunks = answer instanceof Uint8Array ? [answer] : answer;
    void chunks.reduce((previous, chunk) => previous.then(() => tick()).then(() => this.push(chunk)), Promise.resolve());
  }
  onData(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
  async flush() {
  }
  async close() {
    this.connected = false;
  }
  /** Bytes the scale sends now (a continuous scale, or noise). Ignored while closed. */
  push(bytes) {
    if (this.connected) this.listeners.forEach((listener) => listener(Uint8Array.from(bytes)));
  }
  /** The port drops by itself, like a pulled cable. */
  drop() {
    this.connected = false;
  }
};
var tick = () => new Promise((resolve) => setTimeout(resolve, 0));
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  FrameReaders,
  MemoryTransport,
  PortResolver,
  SCALE_FIXES,
  ScaleCancelledException,
  ScaleConfigException,
  ScaleDependencyException,
  ScaleErrorCode,
  ScaleException,
  ScaleLib,
  ScaleMessages,
  ScaleModel,
  ScaleModels,
  ScaleNotSupportedException,
  ScalePortException,
  ScaleProtocolBase,
  ScaleResponder,
  ScaleSession,
  SerialTransport,
  SimulatorTransport,
  TcpTransport,
  WeightStatus,
  createProtocol,
  formatMessage,
  fromCompatName,
  fromOrdinal,
  listModels,
  parseBridge,
  probeModels,
  toReading
});
//# sourceMappingURL=index.cjs.map