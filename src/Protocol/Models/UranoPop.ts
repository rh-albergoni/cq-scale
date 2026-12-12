import { copy, pos, toText, trim } from '../Base/CompatNumber.js';
import { INTEGER_DECIMALS, parseWeightField } from '../Base/GenericParser.js';
import { ScaleProtocolBase, type Interpretation } from '../Base/ScaleProtocolBase.js';

const STATES: Readonly<Record<string, number>> = { I: -1, N: -2 };
/** USE-P2: the 6 chars of the weight end 1 byte before the `kg`. */
const P2_BACK = 7;
const P2_LENGTH = 6;

/**
 * Urano POP, two protocols: USE-CB2 (`PESO L:  1,250kg`) and USE-P2 (`01.250 kg` CRLF).
 * The frame is everything that arrived. The 600 ms it needs before the read is in the registry.
 */
export class UranoPop extends ScaleProtocolBase {
  override interpret(frame: Uint8Array): Interpretation {
    const r = toText(frame);
    let field = '';
    if (pos('PESO L:', r) > 0) {
      const start = pos(':', r) + 2;
      field = copy(r, start, pos('g', r) - 1 - start);
    } else if (pos('kg', r) > 0) {
      field = copy(r, pos('kg', r) - P2_BACK, P2_LENGTH);
    }
    return parseWeightField(trim(field), INTEGER_DECIMALS, this.decimalSeparator, STATES);
  }
}
