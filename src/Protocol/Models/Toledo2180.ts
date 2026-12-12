import { copy, pos, toText, trim } from '../Base/CompatNumber.js';
import { untilCr } from '../Base/FrameReaders.js';
import { NO_DECIMALS, parseWeightField } from '../Base/GenericParser.js';
import { ScaleProtocolBase, type FrameSplit, type Interpretation } from '../Base/ScaleProtocolBase.js';

/** Toledo 2180 and Ti420: one line, the weight is the 6 chars after the backtick, never divided. */
export class Toledo2180 extends ScaleProtocolBase {
  /** One line per frame. The session reads the lines the registry asks for. */
  override frame(buffer: Uint8Array): FrameSplit | null {
    return untilCr(buffer);
  }

  override interpret(frame: Uint8Array): Interpretation {
    const r = toText(frame);
    if (r === '') return { code: 0, kgText: null };
    const tick = pos('`', r);
    // without the backtick the original parsed `I`, which fails and gives 0
    const field = tick > 0 ? trim(copy(r, tick + 1, 6)) : 'I';
    return parseWeightField(field, NO_DECIMALS, this.decimalSeparator, {});
  }
}
