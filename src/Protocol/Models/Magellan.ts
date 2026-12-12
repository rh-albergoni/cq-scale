import { copy, pos, posFrom, toText, trim } from '../Base/CompatNumber.js';
import { CR, cut, stxEtxOrCr, type FrameReader } from '../Base/FrameReaders.js';
import { INTEGER_DECIMALS, parseWeightField, STATE_BY_LETTER } from '../Base/GenericParser.js';
import { ScaleProtocolBase, type FrameSplit, type Interpretation } from '../Base/ScaleProtocolBase.js';
import { interpretAFrame } from '../Fixes/Fix05ToledoStatusBits.js';

const TWO_DECIMALS = 2;
const TWO_DECIMALS_BIT = 0x08;
/** The A frame is the only one longer than this. */
const A_LONGER_THAN = 20;
/** A: STX up to the CR, the checksum byte comes after it. */
const A_LENGTH_UP_TO_CR = 22;

/** Magellan scanner-scale (Toledo mode): A (23 bytes), B (`STX PPPPP ETX`) and C (`STX PPPPP CR`). */
export class Magellan extends ScaleProtocolBase {
  /** Implied decimals of an integer weight. An A frame with the bit on switches to 2 and it sticks. */
  private decimals = INTEGER_DECIMALS;

  override frame(buffer: Uint8Array): FrameSplit | null {
    return magellanFrame(buffer);
  }

  override interpret(frame: Uint8Array): Interpretation {
    const r = toText(frame);
    if (this.fixes.has('FIX-05') && r.length > A_LONGER_THAN) return interpretAFrame(r, pos('\x02', r), this.decimalSeparator) ?? { code: -9, kgText: null };

    const field = trim(this.weightField(r));
    // only the dot is swapped, so a comma with a dot separator is not a number
    if (this.decimalSeparator === '.' && field.includes(',')) return { code: STATE_BY_LETTER[copy(field, 1, 1)] ?? 0, kgText: null };
    return parseWeightField(field, this.decimals, this.decimalSeparator, STATE_BY_LETTER);
  }

  private weightField(r: string): string {
    const p = pos('\x02', r);
    if (r.length > A_LONGER_THAN) {
      // S2 is read at a fixed index, so it is right only when the STX is the first byte
      if ((copy(r, 9, 1).charCodeAt(0) & TWO_DECIMALS_BIT) !== 0) this.decimals = TWO_DECIMALS;
      return copy(r, p + 2, 6);
    }
    const end = posFrom('\x03', r, p + 1) || posFrom('\r', r, p + 1) || r.length + 1;
    return copy(r, p + 1, end - p - 1);
  }
}

/** B and C end at the ETX or CR. A ends at the CR at offset 21 plus its checksum byte. */
const magellanFrame: FrameReader = (buffer) => {
  const split = stxEtxOrCr(buffer);
  if (split === null || split.frame.length !== A_LENGTH_UP_TO_CR || split.frame.at(-1) !== CR) return split;
  const start = buffer.length - split.rest.length - split.frame.length;
  return cut(buffer, start, start + A_LENGTH_UP_TO_CR + 1);
};
