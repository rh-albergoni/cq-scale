import { toText } from '../Base/CompatNumber.js';
import { lastComplete, untilLf } from '../Base/FrameReaders.js';
import { ScaleProtocolBase, type FrameSplit, type Interpretation } from '../Base/ScaleProtocolBase.js';
import { parseFm1Fm2Fm9 } from './WeightFm1Fm2Fm9.js';

const lastPacket = lastComplete(untilLf);

/** Weightech WT3000IR ABS: Fm1/Fm2/Fm9 packets, the last one wins. */
export class WeightechWt3000irAbs extends ScaleProtocolBase {
  override frame(buffer: Uint8Array): FrameSplit | null {
    return lastPacket(buffer);
  }

  override interpret(frame: Uint8Array): Interpretation {
    return parseFm1Fm2Fm9(toText(frame), this.decimalSeparator, this.fixes);
  }
}
