import { DEFAULT_DECIMAL_SEPARATOR, type DecimalSeparator, type NumberSeparator } from '../Base/CompatNumber.js';
import type { ScaleFix } from './ScaleFixes.js';

/** FIX-09: numbers take `.` and `,` in every model. Without it, only the separator of the emulated Windows. */
export function numberSeparator(fixes: ReadonlySet<ScaleFix>, compat: DecimalSeparator = DEFAULT_DECIMAL_SEPARATOR): NumberSeparator {
  return fixes.has('FIX-09') ? 'any' : compat;
}
