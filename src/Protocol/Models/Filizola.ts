import { copy, decimalText, pos, posFrom, strToFloat, toText, trim, type NumberSeparator } from '../Base/CompatNumber.js';
import { stxEtxOrCr } from '../Base/FrameReaders.js';
import { INTEGER_DECIMALS, parseWeightField, STATE_BY_LETTER } from '../Base/GenericParser.js';
import { ScaleProtocolBase, type FrameSplit, type Interpretation } from '../Base/ScaleProtocolBase.js';

/** A longer field has padding after the weight: only its first 6 chars are read. */
const LONG_FIELD = 10;
const LONG_HEAD = 6;

/** Filizola (MF, BP, CS, Platina, C&F C6MT): `STX PPPPP ETX` or `STX PP.PPP CR`. */
export class Filizola extends ScaleProtocolBase {
  override frame(buffer: Uint8Array): FrameSplit | null {
    return stxEtxOrCr(buffer);
  }

  override interpret(frame: Uint8Array): Interpretation {
    const r = toText(frame);
    // without an STX the field starts at the first byte
    const p = pos('\x02', r);
    const end = posFrom('\x03', r, p + 1) || posFrom('\r', r, p + 1) || r.length + 1;
    const field = copy(r, p + 1, end - p - 1);

    if (field.length > LONG_FIELD) return longField(field, this.decimalSeparator);
    return parseWeightField(trim(field), INTEGER_DECIMALS, this.decimalSeparator, STATE_BY_LETTER);
  }
}

/** The head is read without swapping the separator, so on a comma machine `01.250` here falls to the letter. */
function longField(field: string, separator: NumberSeparator): Interpretation {
  const value = strToFloat(copy(field, 1, LONG_HEAD), separator);
  if (value === null) return { code: STATE_BY_LETTER[copy(trim(field), 1, 1)] ?? 0, kgText: null };
  // shortcut: a head with a comma gets kgText from the float, switch to text math if a real scale sends it
  return { code: value / 10 ** INTEGER_DECIMALS, kgText: Number.isInteger(value) ? decimalText(value, INTEGER_DECIMALS) : String(value / 10 ** INTEGER_DECIMALS) };
}
