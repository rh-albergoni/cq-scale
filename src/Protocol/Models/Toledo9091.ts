import { copy, decimalText, pos, strToInt, toText } from '../Base/CompatNumber.js';
import { CR, stxUntil } from '../Base/FrameReaders.js';
import { INTEGER_DECIMALS, parseNumber } from '../Base/GenericParser.js';
import { ScaleProtocolBase, type FrameSplit, type Interpretation } from '../Base/ScaleProtocolBase.js';

/** The frame ends with CR and one checksum byte. */
const frameWithChecksum = stxUntil(CR, 1);

/** Toledo 9091, 8530 and 8540: the raw integer after the status bytes, never divided and without states. */
export class Toledo9091 extends ScaleProtocolBase {
  override frame(buffer: Uint8Array): FrameSplit | null {
    return frameWithChecksum(buffer);
  }

  override interpret(frame: Uint8Array): Interpretation {
    const r = toText(frame);
    const p = pos('\x02', r);
    if (p === 0) return { code: -9, kgText: null };
    if (this.fixes.has('FIX-05')) return this.fixedWeight(r, p);
    // byte 4 is read as the spacer of the 8530/8540 frame, but it is the third status byte
    const start = copy(r, 4, 1) === ' ' ? 5 : 4;
    const units = strToInt(copy(r, start, 6)) ?? 0;
    return { code: units, kgText: decimalText(units, 0) };
  }

  /** FIX-05: the spacer of the 8530/8540 is the byte after SWC (relative to the STX) and the weight has 3 decimals, like the rest of the family. */
  private fixedWeight(r: string, p: number): Interpretation {
    const start = copy(r, p + 4, 1) === ' ' ? p + 5 : p + 4;
    return parseNumber(copy(r, start, 6), INTEGER_DECIMALS, this.decimalSeparator) ?? { code: -9, kgText: null };
  }
}
