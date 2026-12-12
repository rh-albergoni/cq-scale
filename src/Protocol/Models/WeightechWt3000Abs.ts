import { weightechUsUnstable } from '../Fixes/Fix08SingleFrame.js';
import { WeightechWt1000 } from './WeightechWt1000.js';

/**
 * Weightech WT3000 ABS: `ST,NT,+  0.876kg` CRLF read with the WT1000 rules. The sign is lost and the
 * unstable test looks for a `1` that never comes (FIX-08 reads `US`).
 */
export class WeightechWt3000Abs extends WeightechWt1000 {
  protected override readonly frameLength = 16;
  protected override readonly weightAt = { start: 8, length: 7 };

  protected override unstable(text: string): boolean {
    return super.unstable(text) || weightechUsUnstable(this.fixes, text);
  }
}
