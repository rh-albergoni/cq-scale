import { copy, toText, trim } from '../Base/CompatNumber.js';
import { lastComplete, stxCr } from '../Base/FrameReaders.js';
import { INTEGER_DECIMALS, parseNumber } from '../Base/GenericParser.js';
import { ScaleProtocolBase, type FrameSplit, type Interpretation } from '../Base/ScaleProtocolBase.js';

const FIELD_LENGTH = 8;
const STATE_BY_STATUS: Readonly<Record<string, number>> = { MP: -1, MN: -2 };
const lastFrame = lastComplete(stxCr);

/** Lenke LK2500: sends `STX 0001250 ss CR` by itself. The separator is not swapped, so a `.` on pt-BR reads 0. */
export class Lenke extends ScaleProtocolBase {
  override frame(buffer: Uint8Array): FrameSplit | null {
    return lastFrame(buffer);
  }

  override interpret(frame: Uint8Array): Interpretation {
    const r = toText(frame);
    const state = STATE_BY_STATUS[copy(r, 9, 2)];
    if (state !== undefined) return { code: state, kgText: null };
    // the field starts at the configured position (0 = the STX, which the trim drops)
    const field = trim(copy(r, this.position.start, FIELD_LENGTH));
    return parseNumber(field, INTEGER_DECIMALS, this.decimalSeparator) ?? { code: 0, kgText: null };
  }
}
