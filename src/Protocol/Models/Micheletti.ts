import { copy, toText, trim } from '../Base/CompatNumber.js';
import { stxEtx } from '../Base/FrameReaders.js';
import { parseKg, swapSeparator } from '../Base/GenericParser.js';
import { ScaleProtocolBase, type FrameSplit, type Interpretation } from '../Base/ScaleProtocolBase.js';

/** Micheletti: the weight is at chars 4–10, never divided. No states, anything unreadable is 0. */
export class Micheletti extends ScaleProtocolBase {
  override frame(buffer: Uint8Array): FrameSplit | null {
    return stxEtx(buffer);
  }

  override interpret(frame: Uint8Array): Interpretation {
    const field = swapSeparator(trim(copy(toText(frame), 4, 7)), this.decimalSeparator);
    return parseKg(field, this.decimalSeparator) ?? { code: 0, kgText: null };
  }
}
