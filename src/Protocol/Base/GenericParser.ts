import { copy, decimalText, hasSeparator, strToFloat, strToInt, toDot, trim, type NumberSeparator } from './CompatNumber.js';
import type { Interpretation } from './ScaleProtocolBase.js';

/** Where the weight is in the frame: 1-based `start` and a char count (not an end position). */
export interface ScalePosition {
  start: number;
  length: number;
}

/** Integer without a separator is read as grams. */
export const INTEGER_DECIMALS = 3;

/** Integer without a separator is already the weight. */
export const NO_DECIMALS = 0;

/** The letter that fills the field when there is no weight. */
export const STATE_BY_LETTER: Readonly<Record<string, number>> = { I: -1, N: -2, S: -10 };

/** Reads the weight at `position`. Without a position it never reads a weight (always 0). */
export function parseByPosition(text: string, position: ScalePosition, separator: NumberSeparator): Interpretation {
  if (text === '' || (position.start === 0 && position.length === 0)) return { code: 0, kgText: null };

  const field = trim(copy(text, position.start, position.length));
  // an empty field crashed the original while it looked at the first char
  if (field === '') return { code: -9, kgText: null, error: 'EAccessViolation' };
  return parseWeightField(field, INTEGER_DECIMALS, separator, STATE_BY_LETTER);
}

/**
 * Trimmed field → weight. With `.` or `,` it is read as kg, without it is an integer with `decimals` implied.
 * Anything else is the state of its first letter (0 for an unknown letter).
 */
export function parseWeightField(
  field: string,
  decimals: number,
  separator: NumberSeparator,
  states: Readonly<Record<string, number>>,
): Interpretation {
  return parseNumber(swapSeparator(field, separator), decimals, separator) ?? { code: states[field.charAt(0)] ?? 0, kgText: null };
}

/** Like `parseWeightField` with no separator swap and no states. `null` when it is not a number. */
export function parseNumber(text: string, decimals: number, separator: NumberSeparator): Interpretation | null {
  if (hasSeparator(text, separator)) return parseKg(text, separator);
  const units = strToInt(text);
  return units === null ? null : { code: units / 10 ** decimals, kgText: decimalText(units, decimals) };
}

/** Every `.` and `,` becomes the decimal separator. `'any'` already takes both. */
export function swapSeparator(text: string, separator: NumberSeparator): string {
  return separator === 'any' ? text : text.replace(/[.,]/g, separator);
}

/** Decimal text in kg (no swap, spaces at the ends allowed) → weight. `null` when it is not a number. */
export function parseKg(text: string, separator: NumberSeparator): Interpretation | null {
  const kg = strToFloat(text, separator);
  return kg === null ? null : { code: kg, kgText: toDot(trim(text), separator) };
}
