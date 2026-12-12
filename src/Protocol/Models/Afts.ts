import { copy, toText, trim } from '../Base/CompatNumber.js';
import { stxEtx } from '../Base/FrameReaders.js';
import { NO_DECIMALS, parseWeightField, STATE_BY_LETTER } from '../Base/GenericParser.js';
import { ScaleProtocolBase, type FrameSplit, type Interpretation } from '../Base/ScaleProtocolBase.js';

/** AFTS: the weight is at chars 2–8, written backwards (`052.100` = 1,250). Never divided. */
export class Afts extends ScaleProtocolBase {
  override frame(buffer: Uint8Array): FrameSplit | null {
    return stxEtx(buffer);
  }

  override interpret(frame: Uint8Array): Interpretation {
    const field = [...trim(copy(toText(frame), 2, 7))].reverse().join('');
    return parseWeightField(field, NO_DECIMALS, this.decimalSeparator, STATE_BY_LETTER);
  }
}
