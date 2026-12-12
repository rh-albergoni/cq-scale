import { copy, pos, toText, trim } from '../Base/CompatNumber.js';
import { stxCr } from '../Base/FrameReaders.js';
import { INTEGER_DECIMALS, parseWeightField } from '../Base/GenericParser.js';
import { ScaleProtocolBase, type FrameSplit, type Interpretation } from '../Base/ScaleProtocolBase.js';

const EMPTY: Interpretation = { code: 0, kgText: null };
const STATE_WITHOUT_TARE: Readonly<Record<string, number>> = { x: -1, r: -2, s: -10 };
/** With tare, `s` means waiting for the weight. */
const STATE_WITH_TARE: Readonly<Record<string, number>> = { y: -1, s: 0 };

/** Toledo 2090N: STX SWA SWB SWC WEIGHT(6) TARE(6) CR. The state letter depends on the tare. */
export class Toledo2090N extends ScaleProtocolBase {
  override frame(buffer: Uint8Array): FrameSplit | null {
    return stxCr(buffer);
  }

  override interpret(frame: Uint8Array): Interpretation {
    const r = toText(frame);
    const p = pos('\x02', r);
    const weightField = trim(copy(r, p + 4, 6));
    if (weightField === '') return EMPTY;

    // FIX-05: indexes relative to the STX, and a missing tare no longer throws the weight away
    const fixed = this.fixes.has('FIX-05');
    // any conversion error gave 0, a missing tare included (the weight already read is lost)
    const weight = parseWeightField(weightField, INTEGER_DECIMALS, this.decimalSeparator, {});
    const tare = parseWeightField(trim(copy(r, p + 10, 6)), INTEGER_DECIMALS, this.decimalSeparator, {});
    if (weight.kgText === null || (tare.kgText === null && !fixed)) return EMPTY;

    // the flag is read at a fixed index, so it is right only when the STX is the first byte
    const states = tare.code > 0 ? STATE_WITH_TARE : STATE_WITHOUT_TARE;
    const state = states[copy(r, fixed ? p + 2 : 3, 1)];
    return state === undefined ? weight : { code: state, kgText: null };
  }
}
