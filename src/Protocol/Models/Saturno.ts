import { copy, pos, toText } from '../Base/CompatNumber.js';
import { untilLf } from '../Base/FrameReaders.js';
import { parseKg, STATE_BY_LETTER } from '../Base/GenericParser.js';
import { ScaleProtocolBase, type FrameSplit, type Interpretation } from '../Base/ScaleProtocolBase.js';
import { unlessMoving } from '../Fixes/Fix06IgnoredStates.js';

const NO_MARK_LENGTH = 9;

/** Saturno: `001,250E` CRLF (`E` stable, `O` oscillating, both give the weight without FIX-06). The separator is not swapped. */
export class Saturno extends ScaleProtocolBase {
  override frame(buffer: Uint8Array): FrameSplit | null {
    return untilLf(buffer);
  }

  override interpret(frame: Uint8Array): Interpretation {
    const text = cleanText(toText(frame));
    const mark = pos('E', text) || pos('O', text);
    const field = mark > 0 ? copy(text, 1, mark - 1) : copy(text, 1, NO_MARK_LENGTH);
    const weight = parseKg(field, this.decimalSeparator) ?? { code: STATE_BY_LETTER[copy(field, 1, 1)] ?? 0, kgText: null };
    return unlessMoving(this.fixes, mark > 0 && copy(text, mark, 1) === 'O', weight);
  }
}

/** Digits with bit 7 on (`B0`–`B9`) back to `0`–`9`, line ends out, ASCII letters in upper case. */
function cleanText(r: string): string {
  return r
    .replace(/[\xb0-\xb9]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x80))
    .replace(/\r|\n|\[CR\]|\[LF\]/g, '')
    .replace(/[a-z]/g, (c) => c.toUpperCase());
}
