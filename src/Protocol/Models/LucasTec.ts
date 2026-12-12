import { copy, pos, posLast, toText } from '../Base/CompatNumber.js';
import { untilCr } from '../Base/FrameReaders.js';
import { INTEGER_DECIMALS, parseWeightField } from '../Base/GenericParser.js';
import { ScaleProtocolBase, type FrameSplit, type Interpretation } from '../Base/ScaleProtocolBase.js';


/**
 * LucasTec ticket line: `50.00 kg B  0.60 kg T  49.40 kg L`. Net when above 0, else gross. Tare above gross is negative.
 * One line per frame. The session reads the 4 lines the registry asks for.
 */
export class LucasTec extends ScaleProtocolBase {
  override frame(buffer: Uint8Array): FrameSplit | null {
    return untilCr(buffer);
  }

  override interpret(frame: Uint8Array): Interpretation {
    const r = toText(frame);
    if (pos('kg B ', r) === 0) return { code: 0, kgText: null };

    const [gross, tare, net] = ['B', 'T', 'L'].map((label) => this.labeled(r, label));
    if (gross === undefined || tare === undefined || net === undefined) return { code: -9, kgText: null, error: 'EConvertError' };
    if (tare.code > gross.code) return { code: -2, kgText: null };
    return net.code > 0 ? net : gross;
  }

  /** The number between the last space and ` kg <label>`. */
  private labeled(r: string, label: string): Interpretation | undefined {
    const at = pos(` kg ${label}`, r);
    const before = copy(r, 1, at - 1);
    const weight = parseWeightField(copy(before, posLast(' ', before) + 1, before.length), INTEGER_DECIMALS, this.decimalSeparator, {});
    return at > 0 && weight.kgText !== null ? weight : undefined;
  }
}
