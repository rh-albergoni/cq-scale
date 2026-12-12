import { ScaleConfigException } from '../../Exceptions/ScaleConfigException.js';
import type { ScaleFix } from './ScaleFixes.js';

/** The price field has 6 digits in cents: up to 9.999,99. */
export const MAX_PRICE_CENTS = 999_999;

/** FIX-04: a price the field cannot hold is refused. Without it the first 6 digits go, like the original. */
export function checkPriceFits(fixes: ReadonlySet<ScaleFix>, cents: number): void {
  if (fixes.has('FIX-04') && cents > MAX_PRICE_CENTS) {
    throw new ScaleConfigException({ reason: 'O preço por quilo vai até 9.999,99. A balança não mostra um preço maior.' });
  }
}
