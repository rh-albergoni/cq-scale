import type { Interpretation } from '../Base/ScaleProtocolBase.js';
import type { ScaleFix } from './ScaleFixes.js';

/** FIX-03: a `-` the frame sent makes the weight negative. States and zero stay as they are. */
export function keepSign(fixes: ReadonlySet<ScaleFix>, result: Interpretation, sign: string): Interpretation {
  if (!fixes.has('FIX-03') || sign !== '-' || result.kgText === null || result.code <= 0) return result;
  return { code: -result.code, kgText: `-${result.kgText}` };
}

/** The signs the Self-Checkout text loses. With FIX-03 only the `+` goes. */
export function signsToDrop(fixes: ReadonlySet<ScaleFix>): RegExp {
  return fixes.has('FIX-03') ? /\+/g : /[+-]/g;
}
