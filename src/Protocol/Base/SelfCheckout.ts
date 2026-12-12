import { ScaleConfigException } from '../../Exceptions/ScaleConfigException.js';
import { signsToDrop } from '../Fixes/Fix03KeepSign.js';
import { checkPriceFits } from '../Fixes/Fix04PriceLimit.js';
import { padLeft, trim } from './CompatNumber.js';
import { ETX, STX } from './FrameReaders.js';
import { STATE_BY_LETTER } from './GenericParser.js';
import { ScaleProtocolBase } from './ScaleProtocolBase.js';

const TARE = 0x54; // 'T'
const ZERO = 0x5a; // 'Z'
const DISPLAY = 0x4c; // 'L'

const PRICE_DIGITS = 6;

/** `C` = the scale is capturing zero while it turns on, `E` = calibration error. */
export const SELF_CHECKOUT_LETTERS: Readonly<Record<string, number>> = { ...STATE_BY_LETTER, C: -11, E: -12 };

/** The Self-Checkout format (`+PPP,PPP`) written as the letters the parser knows. */
const SELF_CHECKOUT_STATES: ReadonlyArray<readonly [string, string]> = [
  ['+III,III', 'IIIII'],
  ['-III,III', 'NNNNN'],
  ['+SSS,SSS', 'SSSSS'],
];

/** Base of the scales with tare, zero, display and price per kg commands. */
export abstract class SelfCheckout extends ScaleProtocolBase {
  override tareRequest(): Uint8Array {
    return Uint8Array.of(TARE);
  }

  override zeroRequest(): Uint8Array {
    return Uint8Array.of(ZERO);
  }

  override displayRequest(): Uint8Array {
    return Uint8Array.of(DISPLAY);
  }

  /** STX + price in cents with 6 digits + ETX. Seven digits keep only the first six, like the original (FIX-04 refuses them). */
  override pricePerKgRequest(price: number): Uint8Array {
    if (!Number.isFinite(price) || price < 0) {
      throw new ScaleConfigException({ reason: 'O preço por quilo precisa ser um número a partir de zero.' });
    }
    const cents = Math.round(price * 100);
    checkPriceFits(this.fixes, cents);
    const digits = padLeft(String(cents), PRICE_DIGITS, '0');
    return Uint8Array.from([STX, ...Array.from(digits, (c) => c.charCodeAt(0)), ETX]);
  }

  /** Turns the Self-Checkout format into the letters. Drops every sign (a negative weight reads as positive) unless FIX-03 is on. */
  protected fixWeightText(text: string): string {
    let fixed = trim(text);
    for (const [from, to] of SELF_CHECKOUT_STATES) fixed = fixed.replaceAll(from, to);
    return fixed.replace(signsToDrop(this.fixes), '');
  }
}
