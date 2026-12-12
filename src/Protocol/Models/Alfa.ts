import { copy, hasSeparator, onlyNumber, toText, trim } from '../Base/CompatNumber.js';
import { stxEtx } from '../Base/FrameReaders.js';
import { parseNumber, STATE_BY_LETTER, swapSeparator } from '../Base/GenericParser.js';
import { ScaleProtocolBase, type FrameSplit, type Interpretation } from '../Base/ScaleProtocolBase.js';

const DECIMALS = 2;

/** Alfa: the weight is at chars 5–10. Without a separator only the digits count, with 2 implied decimals. */
export class Alfa extends ScaleProtocolBase {
  override frame(buffer: Uint8Array): FrameSplit | null {
    return stxEtx(buffer);
  }

  override interpret(frame: Uint8Array): Interpretation {
    const r = toText(frame);
    const field = swapSeparator(copy(r, 5, 6), this.decimalSeparator);
    const number = hasSeparator(field, this.decimalSeparator) ? field : onlyNumber(field);
    // when it fails the state comes from the whole answer, not from the field
    return parseNumber(number, DECIMALS, this.decimalSeparator) ?? { code: STATE_BY_LETTER[copy(trim(r), 1, 1)] ?? 0, kgText: null };
  }
}
