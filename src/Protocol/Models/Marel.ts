import { copy, posLast, toText, trim } from '../Base/CompatNumber.js';
import { fixedLength, lastComplete } from '../Base/FrameReaders.js';
import { NO_DECIMALS } from '../Base/GenericParser.js';
import { ScaleProtocolBase, type FrameSplit, type Interpretation } from '../Base/ScaleProtocolBase.js';
import { weightOrLetter } from './Digitron.js';

const WEIGHT_OFFSET = 14;
const FIELD_LENGTH = 9;
const lastFrame = lastComplete(fixedLength(WEIGHT_OFFSET + FIELD_LENGTH));

/** Marel CG62XL: 9 chars at 14 after the last STX, never divided. Anything unreadable is -9. */
export class Marel extends ScaleProtocolBase {
  override frame(buffer: Uint8Array): FrameSplit | null {
    return lastFrame(buffer);
  }

  override interpret(frame: Uint8Array): Interpretation {
    const r = toText(frame);
    const field = trim(copy(r, posLast('\x02', r) + WEIGHT_OFFSET, FIELD_LENGTH));
    return weightOrLetter(field, NO_DECIMALS, this.decimalSeparator);
  }
}
