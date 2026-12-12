import { copy } from '../Base/CompatNumber.js';
import type { Interpretation } from '../Base/ScaleProtocolBase.js';
import type { ScaleFix } from './ScaleFixes.js';

const UNSTABLE: Interpretation = { code: -1, kgText: null };
const INVALID: Interpretation = { code: -9, kgText: null };

/** FIX-06: the scale marks the weight as moving (2090 flag `x`, Saturno `O`). Without it the weight goes as stable. */
export function unlessMoving(fixes: ReadonlySet<ScaleFix>, moving: boolean, weight: Interpretation): Interpretation {
  return fixes.has('FIX-06') && moving ? UNSTABLE : weight;
}

/** FIX-06: Precision with a leading STX reads its status after it. Without it the STX hides the status. */
export function afterStx(fixes: ReadonlySet<ScaleFix>, r: string): string {
  return fixes.has('FIX-06') && copy(r, 1, 1) === '\x02' ? copy(r, 2, r.length) : r;
}

/** FIX-06: Magna `I` is unstable. Without it only `N` is a state. */
export function magnaStates(fixes: ReadonlySet<ScaleFix>): Readonly<Record<string, number>> {
  return fixes.has('FIX-06') ? { N: -2, I: -1 } : { N: -2 };
}

/** FIX-06: WT27R reads the net weight (`L:±NNNNNN`). Without it the gross (`B:±NNNNNN`), which charges the tare. */
export function wt27rWeightAt(fixes: ReadonlySet<ScaleFix>): { sign: number; start: number } {
  return fixes.has('FIX-06') ? { sign: 28, start: 29 } : { sign: 9, start: 10 };
}

/** FIX-06: a counting Digitron UL (`D00005`) sends a count, not a weight. Without it the count reads as kg. */
export function countIsInvalid(fixes: ReadonlySet<ScaleFix>, text: string): Interpretation | null {
  return fixes.has('FIX-06') && copy(text, 1, 1) === 'D' ? INVALID : null;
}
