import type { WeightStatus } from './WeightStatus.js';

export interface WeightReading {
  status: WeightStatus;
  /** Only on `ok` (and on `negative` when the frame carries the number). */
  kg: number | null;
  /** Decimal with a dot, exactly as the frame gave it after the decimals rule ('1.250'). Never rounded. */
  kgText: string | null;
  /** The exact number the compat profile returns (golden). Diagnostics only, never business rule. */
  compatCode: number;
  /** Error class name the original parser let escape. */
  compatError?: string;
  /** Weight under the configured `minKg`. The app decides what to do. */
  belowMin?: boolean;
  /** Bytes of the interpreted frame. */
  raw: Uint8Array;
  /** At least one byte arrived. */
  alive: boolean;
  /** pt-BR text for the operator. */
  message: string;
  /** `Date.now()` of the reading. */
  at: number;
}
