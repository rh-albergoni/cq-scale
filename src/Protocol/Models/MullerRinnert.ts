import { copy, onlyNumber, pos, toText, trim } from '../Base/CompatNumber.js';
import { stxEtx } from '../Base/FrameReaders.js';
import { NO_DECIMALS, parseWeightField, STATE_BY_LETTER } from '../Base/GenericParser.js';
import { ScaleProtocolBase, type FrameSplit, type Interpretation } from '../Base/ScaleProtocolBase.js';
import { keepSign } from '../Fixes/Fix03KeepSign.js';
import { mullerDropsDot } from '../Fixes/Fix07SignSpaces.js';

const FIELD_LENGTH = 7;

/** Muller and Rinnert: `STX +PP.PPP ETX`, never divided. Only the Muller keeps the digits when the ETX is left out. */
export class MullerRinnert extends ScaleProtocolBase {
  override frame(buffer: Uint8Array): FrameSplit | null {
    return stxEtx(buffer);
  }

  override interpret(frame: Uint8Array): Interpretation {
    const r = toText(frame);
    // FIX-03: a `-` takes the place of the `+`
    const sign = pos('+', r) || (this.fixes.has('FIX-03') ? pos('-', r) : 0);
    // without a `+` (a negative weight too) the whole answer stays, STX included, and the number fails
    let text = sign > 0 ? copy(r, sign + 1, FIELD_LENGTH) : r;
    if (copy(text, text.length, 1) === '\x03') text = copy(text, 1, text.length - 1);
    // the 7 chars of `+001.250` leave the ETX out and this drops the dot: 1250
    else if (this.info.model === 'muller' && mullerDropsDot(this.fixes)) text = onlyNumber(text);

    const weight = parseWeightField(text, NO_DECIMALS, this.decimalSeparator, {});
    return weight.kgText !== null ? keepSign(this.fixes, weight, copy(r, sign, 1)) : { code: STATE_BY_LETTER[copy(trim(text), 1, 1)] ?? 0, kgText: null };
  }
}
