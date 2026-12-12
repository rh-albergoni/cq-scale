import { copy, pos, toText } from '../Base/CompatNumber.js';
import { CR, lines } from '../Base/FrameReaders.js';
import { parseWeightField } from '../Base/GenericParser.js';
import { ScaleProtocolBase, type FrameSplit, type Interpretation } from '../Base/ScaleProtocolBase.js';
import { unlessMoving } from '../Fixes/Fix06IgnoredStates.js';

const STX_CHAR = '\x02';
const INVALID: Interpretation = { code: -9, kgText: null };
const DECIMALS_BY_LENGTH: Readonly<Record<number, number>> = { 16: 3, 17: 2 };

/** Toledo 2090: the weight is on the 2nd line (the 1st is the tail of the previous answer), flag at char 3. */
export class Toledo2090 extends ScaleProtocolBase {
  override frame(buffer: Uint8Array): FrameSplit | null {
    return twoLines(buffer);
  }

  override interpret(frame: Uint8Array): Interpretation {
    const text = toText(frame);
    if (text === '') return INVALID;

    const line = splitLines(text)[1];
    // the original let the list index error escape to the app
    if (line === undefined) return { ...INVALID, error: 'EStringListError' };

    const decimals = DECIMALS_BY_LENGTH[line.length];
    if (decimals === undefined || (copy(line, 1, 1) !== STX_CHAR && copy(line, 2, 1) !== STX_CHAR)) return INVALID;

    const weight = parseWeightField(copy(line, 5, 7), decimals, this.decimalSeparator, {});
    if (weight.kgText === null) return INVALID;

    switch (copy(line, 3, 1).toLowerCase()) {
      case 'r':
        return weight.code === 0 ? weight : { code: -weight.code, kgText: negated(weight.kgText) };
      case 's':
        return { code: -10, kgText: null };
      case 'x':
        // without FIX-06 the weight goes as it is, like the original
        return unlessMoving(this.fixes, true, weight);
      default:
        return weight;
    }
  }
}

/** Flips the sign of a decimal text without touching its digits. */
function negated(kgText: string): string {
  return kgText.startsWith('-') ? kgText.substring(1) : `-${kgText.replace(/^\+/, '')}`;
}

/** Lines cut at CR, LF or CRLF, stopping at the first NUL. A trailing break does not open an empty line. */
function splitLines(text: string): string[] {
  const nul = pos('\0', text);
  const parts = (nul > 0 ? copy(text, 1, nul - 1) : text).split(/\r\n|\r|\n/);
  if (parts.at(-1) === '') parts.pop();
  return parts;
}

/** Two lines: the tail of the previous answer and the weight line, each up to its CR. */
const twoLines = lines(2, CR);
