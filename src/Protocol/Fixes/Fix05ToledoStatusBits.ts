import { copy, trim, type NumberSeparator } from '../Base/CompatNumber.js';
import { INTEGER_DECIMALS, parseNumber } from '../Base/GenericParser.js';
import type { Interpretation } from '../Base/ScaleProtocolBase.js';

const INVALID: Interpretation = { code: -9, kgText: null };

/** Offset of the CR in the A frame, counted from the STX. */
export const A_CR_OFFSET = 21;
const S1_MOTION = 0x01;
const S1_OUT_OF_RANGE = 0x08;
const S2_TWO_DECIMALS = 0x08;

const byteAt = (r: string, index: number) => copy(r, index, 1).charCodeAt(0);

/**
 * FIX-05 for the A frame of the Toledo and the Magellan (`STX S1 PPPPPP S2 TTTTTT UUUUUU CR CS`), with the STX at `p`.
 * Everything is read from this frame and relative to its STX: the checksum, S1 bit 0 (motion), S1 bit 3 (out of range)
 * and S2 bit 3 (2 decimals). `null` when there is no A frame at `p`.
 */
export function interpretAFrame(r: string, p: number, separator: NumberSeparator): Interpretation | null {
  const cr = p + A_CR_OFFSET;
  if (p === 0 || copy(r, cr, 1) !== '\r') return null;
  if (!checksumOk(r, p, cr)) return INVALID;

  const s1 = byteAt(r, p + 1);
  if ((s1 & S1_OUT_OF_RANGE) !== 0) return { code: -10, kgText: null };
  if ((s1 & S1_MOTION) !== 0) return { code: -1, kgText: null };

  const decimals = (byteAt(r, p + 8) & S2_TWO_DECIMALS) !== 0 ? 2 : INTEGER_DECIMALS;
  return parseNumber(trim(copy(r, p + 2, 6)), decimals, separator) ?? INVALID;
}

/** The byte after `last` is the two's complement of the sum from `first` to `last`. Missing = wrong. */
function checksumOk(r: string, first: number, last: number): boolean {
  const checksum = copy(r, last + 1, 1);
  if (checksum === '') return false;
  let sum = checksum.charCodeAt(0);
  for (let i = first; i <= last; i++) sum += byteAt(r, i);
  // só os 7 bits de baixo: numa linha de 7 bits (7E1) o 8º é paridade
  return (sum & 0x7f) === 0;
}
