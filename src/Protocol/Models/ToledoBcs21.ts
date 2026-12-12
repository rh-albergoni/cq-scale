import { copy, posFrom, posLast, toText, trim } from '../Base/CompatNumber.js';
import { CR, lastComplete, stxUntil } from '../Base/FrameReaders.js';
import { NO_DECIMALS, parseWeightField } from '../Base/GenericParser.js';
import { ScaleProtocolBase, type FrameSplit, type Interpretation } from '../Base/ScaleProtocolBase.js';

const lastStxCr = lastComplete(stxUntil(CR));
const STATE_BY_PREFIX: Readonly<Record<string, number>> = { 'S-': -2, 'D+': -1, 'D-': -1 };

/** Toledo BCS21: `S+` stable weight, `S-` negative, `D±` moving. The number is never divided. */
export class ToledoBcs21 extends ScaleProtocolBase {
  override frame(buffer: Uint8Array): FrameSplit | null {
    return lastStxCr(buffer);
  }

  override interpret(frame: Uint8Array): Interpretation {
    const r = toText(frame);
    const p = posLast('\x02', r);
    const cr = posFrom('\r', r, p + 1);
    // without a CR the cut is empty, so the answer is 0
    const text = cr > 0 ? copy(r, p + 1, cr - p - 1) : '';

    const prefix = copy(text, 1, 2);
    if (prefix !== 'S+') return { code: STATE_BY_PREFIX[prefix] ?? 0, kgText: null };
    const weight = parseWeightField(trim(copy(text, 3, 8)), NO_DECIMALS, this.decimalSeparator, {});
    return weight.kgText === null ? { code: -9, kgText: null } : weight;
  }
}
