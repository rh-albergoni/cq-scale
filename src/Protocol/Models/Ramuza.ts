import { copy, posFrom, posLast, toText } from '../Base/CompatNumber.js';
import { lastComplete, stxEtxOrCr } from '../Base/FrameReaders.js';
import { INTEGER_DECIMALS, parseWeightField } from '../Base/GenericParser.js';
import type { FrameSplit, Interpretation } from '../Base/ScaleProtocolBase.js';
import { SELF_CHECKOUT_LETTERS, SelfCheckout } from '../Base/SelfCheckout.js';

const lastFrame = lastComplete(stxEtxOrCr);

/** Ramuza Self-Checkout: SOF5A (`STX ... ETX`) and SOF06 (`STX peso kg CR`), told apart by the ETX after the last STX. */
export class Ramuza extends SelfCheckout {
  override frame(buffer: Uint8Array): FrameSplit | null {
    return lastFrame(buffer);
  }

  override interpret(frame: Uint8Array): Interpretation {
    const r = toText(frame);
    const p = posLast('\x02', r);
    const etx = posFrom('\x03', r, p + 1);
    const text = etx > 0 ? copy(r, p + 1, etx - p - 1) : sof06Field(r, p);
    return parseWeightField(this.fixWeightText(text), INTEGER_DECIMALS, this.decimalSeparator, SELF_CHECKOUT_LETTERS);
  }
}

/** Up to the CR (or the end) with the `kg` unit removed. */
function sof06Field(r: string, p: number): string {
  const end = posFrom('\r', r, p + 1) || r.length + 1;
  return copy(r, p + 1, end - p - 1).replaceAll('kg', '');
}
