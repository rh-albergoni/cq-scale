import { copy, pos, posLast, toText } from '../Base/CompatNumber.js';
import { untilCr } from '../Base/FrameReaders.js';
import { parseKg, swapSeparator } from '../Base/GenericParser.js';
import { ScaleProtocolBase, type FrameSplit, type Interpretation } from '../Base/ScaleProtocolBase.js';

/** Capital: from the last `E` up to the CR, minus the byte before the CR. Never divided, anything unreadable is 0. */
export class Capital extends ScaleProtocolBase {
  override frame(buffer: Uint8Array): FrameSplit | null {
    return untilCr(buffer);
  }

  override interpret(frame: Uint8Array): Interpretation {
    const r = toText(frame);
    const e = posLast('E', r);
    const field = swapSeparator(copy(r, e + 1, pos('\r', r) - e - 2), this.decimalSeparator);
    return parseKg(field, this.decimalSeparator) ?? { code: 0, kgText: null };
  }
}
