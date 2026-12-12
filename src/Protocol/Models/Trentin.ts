import { copy, onlyNumber, pos, toText } from '../Base/CompatNumber.js';
import { LF, skipLeading, untilCr } from '../Base/FrameReaders.js';
import { INTEGER_DECIMALS, parseNumber, swapSeparator } from '../Base/GenericParser.js';
import { ScaleProtocolBase, type FrameSplit, type Interpretation } from '../Base/ScaleProtocolBase.js';
import { keepSign } from '../Fixes/Fix03KeepSign.js';

const DIGITS = 6;
const CONDEC_START = 3;
const CONDEC_LENGTH = 7;
const STATE_BY_LETTER: Readonly<Record<string, number>> = { O: -10, M: -11 };
const line = skipLeading(LF, untilCr);

/** Trentin: Condec (`STX pol peso KG status CR LF`, the sign is lost) and EL05 (`D000658 CR`). */
export class Trentin extends ScaleProtocolBase {
  override frame(buffer: Uint8Array): FrameSplit | null {
    return line(buffer);
  }

  override interpret(frame: Uint8Array): Interpretation {
    const r = toText(frame);
    const condec = pos('\x02', r) > 0;
    const field = condec ? copy(r, CONDEC_START, CONDEC_LENGTH) : el05Field(r);
    const number = parseNumber(swapSeparator(field, this.decimalSeparator), INTEGER_DECIMALS, this.decimalSeparator);
    // the Condec polarity is the byte before the weight
    return number === null ? { code: STATE_BY_LETTER[copy(field, 1, 1)] ?? 0, kgText: null } : keepSign(this.fixes, number, condec ? copy(r, CONDEC_START - 1, 1) : '');
  }
}

/** The 6 digits before the first CR. Fewer than 6 is read as 0. */
function el05Field(r: string): string {
  const cr = pos('\r', r);
  return cr > DIGITS ? onlyNumber(copy(r, cr - DIGITS, DIGITS)) : '0';
}
