import { copy, pos, toText } from '../Base/CompatNumber.js';
import { ETX, stxUntil } from '../Base/FrameReaders.js';
import { NO_DECIMALS, parseKg, parseWeightField } from '../Base/GenericParser.js';
import { ScaleProtocolBase, type FrameSplit, type Interpretation } from '../Base/ScaleProtocolBase.js';

const IP09_ETX_AT = 15;
/** ETX, then the checksum and the LF. */
const stxEtxCsLf = stxUntil(ETX, 2);
const CONVERT_ERROR: Interpretation = { code: -9, kgText: null, error: 'EConvertError' };

/**
 * Siciliano: IP09 (`STX SIC ±PPPPPP kg B ETX CS LF`, 17 bytes) and IP10 (`STX BR±BBBBBBkg TR±TTTTTTkg ETX CS LF`, 26 bytes).
 * Anything that is not IP09 is read as IP10.
 */
export class Siciliano extends ScaleProtocolBase {
  override frame(buffer: Uint8Array): FrameSplit | null {
    return stxEtxCsLf(buffer);
  }

  override interpret(frame: Uint8Array): Interpretation {
    const r = toText(frame);
    const ip09 = (copy(r, 1, 1) === '\x02' && copy(r, IP09_ETX_AT, 1) === '\x03') || pos('\x03', r) - pos('\x02', r) === IP09_ETX_AT - 1;
    return ip09 ? this.ip09(r) : this.ip10(r);
  }

  private ip09(r: string): Interpretation {
    if (copy(r, 5, 1) === '-') return { code: -2, kgText: null };
    return parseWeightField(copy(r, 6, 6), NO_DECIMALS, this.decimalSeparator, { N: -2 });
  }

  /** Converted before the separator swap and without a guard: on a comma machine the error escaped to the app. */
  private ip10(r: string): Interpretation {
    const tare = parseKg(copy(r, 16, 6), this.decimalSeparator);
    const gross = parseKg(copy(r, 5, 6), this.decimalSeparator);
    if (tare === null || gross === null) return CONVERT_ERROR;
    return copy(r, 4, 1) === '-' ? { code: -2, kgText: null } : gross;
  }
}
