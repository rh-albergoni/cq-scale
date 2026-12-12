import { copy, toText } from '../Base/CompatNumber.js';
import { between } from '../Base/FrameReaders.js';
import { parseKg, swapSeparator } from '../Base/GenericParser.js';
import { ScaleProtocolBase, type FrameSplit, type Interpretation } from '../Base/ScaleProtocolBase.js';

const OPEN = 0x5b;
const CLOSE = 0x5d;
// the original forced the comma whatever the Windows region was
const SEPARATOR = ',';
const inBrackets = between(OPEN, CLOSE);

/**
 * Weigh TRU-Test: asks with `{RW}` and answers `[102.5]` (stable) or `[U102.5]` (unstable).
 * `frame()` hands over what is inside the brackets. Called with the brackets, `interpret` reads 0 like the original.
 */
export class WeighTruTest extends ScaleProtocolBase {
  override frame(buffer: Uint8Array): FrameSplit | null {
    return inBrackets(buffer);
  }

  override interpret(frame: Uint8Array): Interpretation {
    const r = toText(frame);
    // the original checked the `U` while reading, before the parser, so only a frame without brackets gets here
    if (copy(r, 1, 1) === 'U') return { code: -1, kgText: null };
    return parseKg(swapSeparator(r, SEPARATOR), SEPARATOR) ?? { code: 0, kgText: null };
  }
}
