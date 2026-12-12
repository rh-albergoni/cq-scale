import { copy, toText } from '../Base/CompatNumber.js';
import { parseKg, swapSeparator } from '../Base/GenericParser.js';
import { ScaleProtocolBase, type FrameSplit, type Interpretation } from '../Base/ScaleProtocolBase.js';
import { keepSign } from '../Fixes/Fix03KeepSign.js';
import { weightechFrame, weightechFrameStart } from '../Fixes/Fix08SingleFrame.js';

/**
 * Weightech WT1000: `S,BBB.BBB,TTT.TTT,LLL.LLL` CRLF, `S` = `1` unstable. Only the frame after the 1st LF is read,
 * so a single frame gives 0 (FIX-08 reads it). The net weight keeps its sign.
 */
export class WeightechWt1000 extends ScaleProtocolBase {
  protected readonly frameLength: number = 25;
  protected readonly weightAt = { start: 19, length: 7 };

  override frame(buffer: Uint8Array): FrameSplit | null {
    return weightechFrame(this.fixes)(buffer);
  }

  override interpret(frame: Uint8Array): Interpretation {
    const r = toText(frame);
    const text = copy(r, weightechFrameStart(this.fixes, r), this.frameLength);
    if (text.length !== this.frameLength) return { code: 0, kgText: null };
    if (this.unstable(text)) return { code: -1, kgText: null };
    const field = swapSeparator(copy(text, this.weightAt.start, this.weightAt.length), this.decimalSeparator);
    // the WT3000 ABS field starts after the sign, the WT1000 one has it inside
    return keepSign(this.fixes, parseKg(field, this.decimalSeparator) ?? { code: 0, kgText: null }, copy(text, this.weightAt.start - 1, 1));
  }

  protected unstable(text: string): boolean {
    return copy(text, 1, 1) === '1';
  }
}
