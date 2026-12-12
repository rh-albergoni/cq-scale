import { copy, toText, trim } from '../Base/CompatNumber.js';
import { untilLf } from '../Base/FrameReaders.js';
import { parseWeightField } from '../Base/GenericParser.js';
import { ScaleProtocolBase, type FrameSplit, type Interpretation } from '../Base/ScaleProtocolBase.js';
import { wt27rWeightAt } from '../Fixes/Fix06IgnoredStates.js';

const FIELD_LENGTH = 6;
const OVERLOAD_FIELD = '999999';

/** Weightech WT27R (network): `EB,kg,B:±NNNNNN,T:...,L:...` CRLF. Reads the gross weight (the net with FIX-06). An integer in kg is not divided. */
export class WeightechWt27rEth extends ScaleProtocolBase {
  override frame(buffer: Uint8Array): FrameSplit | null {
    return untilLf(buffer);
  }

  override interpret(frame: Uint8Array): Interpretation {
    const text = trim(toText(frame));
    const at = wt27rWeightAt(this.fixes);
    const field = copy(text, at.start, FIELD_LENGTH);
    if (copy(text, 1, 1) === 'I') return { code: -1, kgText: null };
    if (copy(text, at.sign, 1) === '-') return { code: -2, kgText: null };
    if (field === OVERLOAD_FIELD) return { code: -10, kgText: null };
    if (field.length !== FIELD_LENGTH) return { code: 0, kgText: null };
    const decimals = copy(text, 4, 2) === 'kg' ? 0 : 3;
    return parseWeightField(field, decimals, this.decimalSeparator, {});
  }
}
