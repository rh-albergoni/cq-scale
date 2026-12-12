import { copy, pos, toText, type NumberSeparator } from '../Base/CompatNumber.js';
import { stxEtx } from '../Base/FrameReaders.js';
import { parseWeightField, STATE_BY_LETTER } from '../Base/GenericParser.js';
import { ScaleProtocolBase, type FrameSplit, type Interpretation } from '../Base/ScaleProtocolBase.js';

const DECIMALS = 2;
const MAX_LENGTH = 10;

/** Digitron: `STX PPPPP ETX` like the Toledo B, but with 2 implied decimals. Anything unreadable is -9. */
export class Digitron extends ScaleProtocolBase {
  override frame(buffer: Uint8Array): FrameSplit | null {
    return stxEtx(buffer);
  }

  override interpret(frame: Uint8Array): Interpretation {
    let text = copy(toText(frame), 1, MAX_LENGTH);
    if (copy(text, 1, 1) === '\x02') text = copy(text, 2, MAX_LENGTH);
    const etx = pos('\x03', text);
    if (etx > 0) text = copy(text, 1, etx - 1);
    return weightOrLetter(text, DECIMALS, this.decimalSeparator);
  }
}

/** Shared with the Digitron UL: the letter states, and -9 for anything else (an empty answer included). */
export function weightOrLetter(text: string, decimals: number, separator: NumberSeparator): Interpretation {
  const weight = parseWeightField(text, decimals, separator, {});
  return weight.kgText !== null ? weight : { code: STATE_BY_LETTER[copy(text, 1, 1)] ?? -9, kgText: null };
}
