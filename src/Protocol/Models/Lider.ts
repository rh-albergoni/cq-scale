import { copy, posLast, toText } from '../Base/CompatNumber.js';
import { delimited, lastComplete, STX } from '../Base/FrameReaders.js';
import { parseKg, swapSeparator } from '../Base/GenericParser.js';
import { ScaleProtocolBase, type FrameSplit, type Interpretation } from '../Base/ScaleProtocolBase.js';

const SOH = 0x01;
const lastFrame = lastComplete(delimited(SOH, STX));

/** Lider LD2052: sends `SOH 01.250 SP E STX` by itself (`E` stable, `I` unstable). The last stable frame wins. */
export class Lider extends ScaleProtocolBase {
  override frame(buffer: Uint8Array): FrameSplit | null {
    return lastFrame(buffer);
  }

  override interpret(frame: Uint8Array): Interpretation {
    const r = toText(frame);
    const end = posLast('E\x02', r) || posLast('I\x02', r);
    if (end === 0) return { code: 0, kgText: null };
    if (copy(r, end, 1) === 'I') return { code: -1, kgText: null };

    const soh = posLast('\x01', copy(r, 1, end - 1));
    // spaces are leading zeros (and the one before the status a trailing zero)
    const field = copy(r, soh + 1, end - soh - 1).replaceAll(' ', '0');
    return parseKg(swapSeparator(field, this.decimalSeparator), this.decimalSeparator) ?? { code: 0, kgText: null };
  }
}
