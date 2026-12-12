/**
 * Text and number helpers that behave like the original Windows pt-BR runtime.
 * Strings hold one char per byte. Indexes are 1-based. A failed conversion returns `null`
 * where the original would throw, and the caller decides what that means.
 */

export type DecimalSeparator = ',' | '.';

/** What a number may use as its decimal point. `'any'` takes `.` or `,` (no region dependency). */
export type NumberSeparator = DecimalSeparator | 'any';

/** Separator of the Windows pt-BR machine the golden ran on. */
export const DEFAULT_DECIMAL_SEPARATOR: DecimalSeparator = ',';

const INT_MIN = -0x80000000;
const INT_MAX = 0x7fffffff;

/** Bytes → string, one char per byte (no decoding, like an 8-bit string). */
export function toText(bytes: Uint8Array): string {
  let text = '';
  for (const byte of bytes) text += String.fromCharCode(byte);
  return text;
}

/** Removes every char ≤ space from both ends (STX, ETX and CR included). */
export function trim(s: string): string {
  let start = 0;
  let end = s.length;
  while (start < end && s.charCodeAt(start) <= 0x20) start++;
  while (end > start && s.charCodeAt(end - 1) <= 0x20) end--;
  return s.substring(start, end);
}

/** 1-based substring of `count` chars. Index below 1 starts at the first char, past the end gives ''. */
export function copy(s: string, index: number, count: number): string {
  if (count <= 0) return '';
  const start = Math.max(index, 1) - 1;
  return s.substring(start, start + count);
}

/** 1-based position of the first `sub`, 0 when absent. */
export function pos(sub: string, s: string): number {
  return sub === '' ? 0 : s.indexOf(sub) + 1;
}

/** 1-based position of the first `sub` at or after `from`, 0 when absent. */
export function posFrom(sub: string, s: string, from: number): number {
  return sub === '' ? 0 : s.indexOf(sub, Math.max(from, 1) - 1) + 1;
}

/** 1-based position of the last `sub`, 0 when absent. */
export function posLast(sub: string, s: string): number {
  return sub === '' ? 0 : s.lastIndexOf(sub) + 1;
}

/** Pads on the left up to `length`. A longer text keeps only its first `length` chars. */
export function padLeft(s: string, length: number, fill = ' '): string {
  return s.length >= length ? s.substring(0, length) : fill.repeat(length - s.length) + s;
}

/** Keeps only the digits 0–9. */
export function onlyNumber(s: string): string {
  return s.replace(/[^0-9]/g, '');
}

const FLOAT_PATTERNS = {
  ',': /^ *[+-]?(?:\d+(?:,\d*)?|,\d+)(?:[eE][+-]?\d+)? *$/,
  '.': /^ *[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)? *$/,
  any: /^ *[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)(?:[eE][+-]?\d+)? *$/,
} as const satisfies Record<NumberSeparator, RegExp>;

/** The text has the decimal separator (`.` or `,` for `'any'`). */
export function hasSeparator(s: string, separator: NumberSeparator): boolean {
  return separator === 'any' ? /[.,]/.test(s) : s.includes(separator);
}

/** The first decimal separator becomes a dot. */
export function toDot(s: string, separator: NumberSeparator): string {
  return s.replace(separator === 'any' ? /[.,]/ : separator, '.');
}

/** Decimal text → number. Accepts spaces at the ends, sign and exponent. The other separator is not accepted (unless `'any'`). */
export function strToFloat(s: string, separator: NumberSeparator = DEFAULT_DECIMAL_SEPARATOR): number | null {
  if (!FLOAT_PATTERNS[separator].test(s)) return null;
  const value = Number(toDot(s.trim(), separator));
  return Number.isFinite(value) ? value : null;
}

export function strToFloatDef(s: string, fallback: number, separator: NumberSeparator = DEFAULT_DECIMAL_SEPARATOR): number {
  return strToFloat(s, separator) ?? fallback;
}

/** Integer text → 32-bit integer. Leading spaces, sign and `$` hex are accepted, trailing chars are not. */
export function strToInt(s: string): number | null {
  const match = /^ *([+-]?)(\$[0-9A-Fa-f]+|\d+)$/.exec(s);
  if (match === null) return null;
  const [, sign, digits = ''] = match;
  const hex = digits.startsWith('$');
  const magnitude = hex ? Number.parseInt(digits.substring(1), 16) : Number.parseInt(digits, 10);
  // hex fills the 32 bits ($FFFFFFFF = -1), decimal must fit the signed range
  const value = (sign === '-' ? -1 : 1) * (hex ? (magnitude > 0xffffffff ? NaN : magnitude | 0) : magnitude);
  return Number.isNaN(value) || value < INT_MIN || value > INT_MAX ? null : value;
}

/** Integer and implied decimals → decimal text with a dot (`1500`, 3 → `'1.500'`). */
export function decimalText(value: number, decimals: number): string {
  const digits = Math.abs(value).toString().padStart(decimals + 1, '0');
  const cut = digits.length - decimals;
  const text = decimals > 0 ? `${digits.substring(0, cut)}.${digits.substring(cut)}` : digits;
  return value < 0 ? `-${text}` : text;
}
