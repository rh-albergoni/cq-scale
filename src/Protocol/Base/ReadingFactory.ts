import { ScaleMessages } from '../ScaleMessages.js';
import type { WeightReading } from '../WeightReading.js';
import { WeightStatus } from '../WeightStatus.js';
import type { ScaleFix } from '../Fixes/ScaleFixes.js';
import type { Interpretation } from './ScaleProtocolBase.js';

/** Small negative numbers are states, not weights. */
const STATE_BY_CODE: Readonly<Record<number, WeightStatus>> = {
  [-1]: WeightStatus.UNSTABLE,
  [-2]: WeightStatus.NEGATIVE,
  [-10]: WeightStatus.OVERLOAD,
  [-11]: WeightStatus.NOT_READY,
  [-12]: WeightStatus.NOT_READY,
};

const TIMEOUT_OR_ERROR = -9;

export interface ReadingOptions {
  /** Power of ten the weight is divided by (`1000` for a scale that sends grams). `compatCode` is never divided. */
  divisor?: number;
  /** Only marks `belowMin` on an `ok` reading, the app decides. */
  minKg?: number;
  /** Fixes of the protocol that read it. With FIX-03 a negative weight (it has `kgText`) is never taken for a state: -1 kg is not unstable. */
  fixes?: ReadonlySet<ScaleFix>;
}

/** Parser result + the bytes it read → the typed reading the app gets. */
export function toReading(interpretation: Interpretation, raw: Uint8Array, alive: boolean, at = Date.now(), options: ReadingOptions = {}): WeightReading {
  const { code, error } = interpretation;
  const base = { compatCode: code, raw, alive, at };
  const places = Math.round(Math.log10(options.divisor ?? 1));
  const kgText = interpretation.kgText === null ? null : shiftPoint(interpretation.kgText, places);
  // divisão de ponto flutuante é arredondada certo: 1234 / 1000 dá o mesmo número que '1.234'
  const kg = code / 10 ** places;

  if (error !== undefined) return { ...base, ...state(WeightStatus.INVALID), compatError: error };
  const signedWeight = interpretation.kgText !== null && options.fixes?.has('FIX-03') === true;
  if (code === TIMEOUT_OR_ERROR && !signedWeight) return { ...base, ...state(alive ? WeightStatus.INVALID : WeightStatus.NO_RESPONSE) };

  const status = signedWeight ? undefined : STATE_BY_CODE[code];
  if (status !== undefined) return { ...base, ...state(status) };

  if (code < 0) return { ...base, status: WeightStatus.NEGATIVE, kg, kgText, message: ScaleMessages.status.negative };
  const minKg = options.minKg ?? 0;
  const ok = { ...base, status: WeightStatus.OK, kg, kgText, message: code === 0 ? ScaleMessages.emptyPlate : ScaleMessages.status.ok };
  return minKg > 0 ? { ...ok, belowMin: kg < minKg } : ok;
}

/** Moves the decimal point `places` digits left, in the text, so the division never rounds (`'1500'`, 3 → `'1.500'`). */
function shiftPoint(text: string, places: number): string {
  if (places === 0) return text;
  const sign = text.startsWith('-') ? '-' : '';
  const [whole = '', fraction = ''] = text.slice(sign.length).split('.');
  const digits = whole.padStart(places + 1, '0');
  const point = digits.length - places;
  return `${sign}${digits.slice(0, point)}.${digits.slice(point)}${fraction}`;
}

function state(status: WeightStatus) {
  return { status, kg: null, kgText: null, message: ScaleMessages.status[status] };
}
