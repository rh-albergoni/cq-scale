import { copy, toText } from '../Base/CompatNumber.js';
import { ScaleProtocolBase, type Interpretation } from '../Base/ScaleProtocolBase.js';
import { countIsInvalid } from '../Fixes/Fix06IgnoredStates.js';
import { weightOrLetter } from './Digitron.js';

const DECIMALS = 2;
const MAX_LENGTH = 8;
/** Status letters dropped from the start, once each and in this order. */
const PREFIXES = ['D', 'E', 'F', '@'] as const;

/** Digitron UL: the counting scale sends `D00005`, the weighing one `E1234.5`. The status letter is ignored (FIX-06 refuses the count). */
export class DigitronUl extends ScaleProtocolBase {
  override interpret(frame: Uint8Array): Interpretation {
    let text = copy(toText(frame), 1, MAX_LENGTH);
    const count = countIsInvalid(this.fixes, text);
    if (count !== null) return count;
    for (const prefix of PREFIXES) {
      if (copy(text, 1, 1) === prefix) text = copy(text, 2, MAX_LENGTH);
    }
    // no trim: a CR inside the 8 bytes makes it unreadable
    return weightOrLetter(text, DECIMALS, this.decimalSeparator);
  }
}
