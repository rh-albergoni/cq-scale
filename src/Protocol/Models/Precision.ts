import { copy, pos, toText } from '../Base/CompatNumber.js';
import { lastComplete, untilCr } from '../Base/FrameReaders.js';
import { INTEGER_DECIMALS, parseNumber } from '../Base/GenericParser.js';
import { ScaleProtocolBase, type FrameSplit, type Interpretation } from '../Base/ScaleProtocolBase.js';
import { afterStx } from '../Fixes/Fix06IgnoredStates.js';

const DIGITS = 6;
const STATE_BY_STATUS: Readonly<Record<string, number>> = { G: 0, F: 0, A: -1, '@': -1, H: -2, T: -2, M: -2, L: -2, I: -2 };
const lastLine = lastComplete(untilCr);

/** Precision: sends `status 001250 CR` by itself. A leading STX takes the status place, so the state is lost. */
export class Precision extends ScaleProtocolBase {
  override frame(buffer: Uint8Array): FrameSplit | null {
    return lastLine(buffer);
  }

  override interpret(frame: Uint8Array): Interpretation {
    const r = afterStx(this.fixes, toText(frame));
    // the original read the first char of an empty answer
    if (r === '') return { code: -9, kgText: null, error: 'EAccessViolation' };
    const state = STATE_BY_STATUS[copy(r, 1, 1)];
    if (state !== undefined) return { code: state, kgText: null };

    const end = pos('\r', r) || r.length + 1;
    return parseNumber(copy(r, end - DIGITS, DIGITS), INTEGER_DECIMALS, this.decimalSeparator) ?? { code: 0, kgText: null };
  }
}
