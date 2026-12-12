import { toText } from '../Base/CompatNumber.js';
import { lastComplete, untilLf } from '../Base/FrameReaders.js';
import { parseByPosition } from '../Base/GenericParser.js';
import { ScaleProtocolBase, type FrameSplit, type Interpretation } from '../Base/ScaleProtocolBase.js';
import { signNextToDigits } from '../Fixes/Fix07SignSpaces.js';

const lastLine = lastComplete(untilLf);

/**
 * Libratek: sends `ST,GS,+0000.298kg` CRLF by itself and is read by the generic parser.
 * Its own 7/9 position is lost when the model is chosen, so without a configured position it reads 0.
 */
export class Libratek extends ScaleProtocolBase {
  override frame(buffer: Uint8Array): FrameSplit | null {
    return lastLine(buffer);
  }

  override interpret(frame: Uint8Array): Interpretation {
    return parseByPosition(signNextToDigits(this.fixes, toText(frame)), this.position, this.decimalSeparator);
  }
}
