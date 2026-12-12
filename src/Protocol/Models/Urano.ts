import { copy, pos, toText } from '../Base/CompatNumber.js';
import { INTEGER_DECIMALS, parseWeightField } from '../Base/GenericParser.js';
import { ScaleProtocolBase, type Interpretation } from '../Base/ScaleProtocolBase.js';


/**
 * Urano and Urano UDC (only the request differs, it comes from the registry): ticket text with ESC commands,
 * `ESC B * PESO: 5,10kg ESC E`. `*` before `PESO` is stable, a space is unstable.
 * The frame is everything that arrived, the answer has no documented end.
 */
export class Urano extends ScaleProtocolBase {
  override interpret(frame: Uint8Array): Interpretation {
    const r = toText(frame);
    const colon = pos(':', r) || pos('N0', r);
    if (copy(r, pos('PESO', r) - 2, 1) === ' ') return { code: -1, kgText: null };
    if (copy(r, colon + 1, 1) === '-') return { code: -2, kgText: null };
    // the first `g` of the whole answer ends the weight
    const field = copy(r, colon + 2, pos('g', r) - 2 - (colon + 1));
    return parseWeightField(field, INTEGER_DECIMALS, this.decimalSeparator, {});
  }
}
