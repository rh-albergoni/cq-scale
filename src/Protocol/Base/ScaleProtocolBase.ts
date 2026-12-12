import { ScaleNotSupportedException } from '../../Exceptions/ScaleNotSupportedException.js';
import type { ScaleModelInfo } from '../ScaleModel.js';
import { numberSeparator } from '../Fixes/Fix09AnySeparator.js';
import { DEFAULT_PROFILE, resolveFixes, type ScaleFix, type ScaleFixOverrides } from '../Fixes/ScaleFixes.js';
import { toText, type DecimalSeparator, type NumberSeparator } from './CompatNumber.js';
import { parseByPosition, type ScalePosition } from './GenericParser.js';

/** `compat` reads like the original component, `recommended` with the fixes on. */
export type ScaleProfile = 'compat' | 'recommended';

/** What a parser got from one frame. `code` is the number the compat profile returns. */
export interface Interpretation {
  code: number;
  /** Decimal with a dot, as the frame gave it. `null` when the code is a state, not a weight. */
  kgText: string | null;
  /** Error class name the original parser would let escape (`code` is then -9). */
  error?: string;
}

export interface FrameSplit {
  frame: Uint8Array;
  rest: Uint8Array;
}

export interface ProtocolOptions {
  /** Default `recommended`. The golden runs on `compat`. */
  profile?: ScaleProfile;
  /** Single fixes on or off over the profile (`{ 'FIX-05': false }`). */
  fixes?: ScaleFixOverrides;
  /** Where the weight is in the frame (generic parser). */
  position?: ScalePosition;
  /** `','` like the Windows pt-BR the golden ran on. `'.'` mimics an English Windows (not verified). */
  compatDecimalSeparator?: DecimalSeparator;
}

/** One instance per scale: models with sticky state (decimals) keep it here, never globally. */
export abstract class ScaleProtocolBase {
  position: ScalePosition = { start: 0, length: 0 };
  readonly decimalSeparator: NumberSeparator;
  /** Fixes on for this instance. A model asks `fixes.has('FIX-NN')`, never the profile. */
  readonly fixes: ReadonlySet<ScaleFix>;

  constructor(
    readonly info: Readonly<ScaleModelInfo>,
    options: ProtocolOptions = {},
  ) {
    this.fixes = resolveFixes(options.profile ?? DEFAULT_PROFILE, options.fixes);
    this.decimalSeparator = numberSeparator(this.fixes, options.compatDecimalSeparator);
  }

  /** Bytes that ask for the weight. Empty for a scale that sends by itself. */
  request(): Uint8Array {
    return Uint8Array.from(this.info.request);
  }

  /** Splits one frame from what arrived. Default: everything that arrived is the frame. */
  frame(buffer: Uint8Array): FrameSplit | null {
    return buffer.length === 0 ? null : { frame: buffer, rest: new Uint8Array(0) };
  }

  /** Default parser: the weight at `position`. Models with their own format override it. */
  interpret(frame: Uint8Array): Interpretation {
    return parseByPosition(toText(frame), this.position, this.decimalSeparator);
  }

  /** Bytes that send the price per kg to the scale display. */
  pricePerKgRequest(_price: number): Uint8Array {
    throw this.notSupported('preço por quilo');
  }

  /** Byte that toggles the tare (the same turns it on and off). */
  tareRequest(): Uint8Array {
    throw this.notSupported('tara');
  }

  zeroRequest(): Uint8Array {
    throw this.notSupported('zerar');
  }

  /** Byte that toggles the display (the same turns it on and off). */
  displayRequest(): Uint8Array {
    throw this.notSupported('ligar e desligar o visor');
  }

  protected notSupported(feature: string): ScaleNotSupportedException {
    return new ScaleNotSupportedException({ model: this.info.label, feature });
  }
}
