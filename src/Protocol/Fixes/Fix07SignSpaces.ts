import type { ScaleFix } from './ScaleFixes.js';

/**
 * FIX-07: `+   0.298` becomes `   +0.298`, the same length so the configured position still fits.
 * Without it the spaces after the sign break the number (the usual Libratek format reads 0).
 */
export function signNextToDigits(fixes: ReadonlySet<ScaleFix>, text: string): string {
  return fixes.has('FIX-07') ? text.replace(/([+-])( +)/g, '$2$1') : text;
}

/** FIX-07: the Muller keeps the dot of `+001.250`. Without it the dot goes and it reads 1250. */
export function mullerDropsDot(fixes: ReadonlySet<ScaleFix>): boolean {
  return !fixes.has('FIX-07');
}
