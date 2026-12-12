import { copy, toText, trim } from '../Base/CompatNumber.js';
import { untilLf } from '../Base/FrameReaders.js';
import { parseKg, swapSeparator } from '../Base/GenericParser.js';
import { ScaleProtocolBase, type FrameSplit, type Interpretation } from '../Base/ScaleProtocolBase.js';
import { keepSign } from '../Fixes/Fix03KeepSign.js';

/** Libratek WT3000IR: `ST,GS,+   0.298  kg` CRLF. The weight starts after the sign, so the sign is lost. */
export class LibratekWt3000ir extends ScaleProtocolBase {
  override frame(buffer: Uint8Array): FrameSplit | null {
    return untilLf(buffer);
  }

  override interpret(frame: Uint8Array): Interpretation {
    const r = toText(frame);
    const text = swapSeparator(trim(copy(r, 1, 19)), this.decimalSeparator);
    switch (copy(text, 1, 2)) {
      case 'ST':
        // the original converted without a guard, so a bad number escaped to the app
        const weight = parseKg(copy(text, 8, 8), this.decimalSeparator);
        return weight === null ? { code: -9, kgText: null, error: 'EConvertError' } : keepSign(this.fixes, weight, copy(text, 7, 1));
      case 'OL':
        return { code: copy(r, 7, 1) === '-' ? -2 : -10, kgText: null };
      case 'US':
        return { code: -1, kgText: null };
      default:
        return { code: -9, kgText: null };
    }
  }
}
