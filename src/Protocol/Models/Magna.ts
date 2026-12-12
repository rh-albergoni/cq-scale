import { copy, pos, posLast, toText } from '../Base/CompatNumber.js';
import { untilCr } from '../Base/FrameReaders.js';
import { INTEGER_DECIMALS, parseWeightField } from '../Base/GenericParser.js';
import { ScaleProtocolBase, type FrameSplit, type Interpretation } from '../Base/ScaleProtocolBase.js';
import { magnaStates } from '../Fixes/Fix06IgnoredStates.js';

const LONG_FIELD = 10;

/** Magna: asks with `P` and answers `TAB L 1.250kg CR` (format inferred). Only `N` is a state (FIX-06 adds `I`). */
export class Magna extends ScaleProtocolBase {
  override frame(buffer: Uint8Array): FrameSplit | null {
    return untilCr(buffer);
  }

  override interpret(frame: Uint8Array): Interpretation {
    const r = toText(frame);
    // the CR position is used as a count, so without a CR nothing is read
    const text = copy(r, posLast('\t', r), posLast('\r', r) - 1);
    const space = pos(' ', text);
    let field = copy(text, space + 1, pos('k', text) - space - 1);
    if (field.length > LONG_FIELD) field = copy(field, 1, 6);
    return parseWeightField(field, INTEGER_DECIMALS, this.decimalSeparator, magnaStates(this.fixes));
  }
}
