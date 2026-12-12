import { copy, posLast, trim, type NumberSeparator } from '../Base/CompatNumber.js';
import { parseKg, swapSeparator } from '../Base/GenericParser.js';
import type { Interpretation } from '../Base/ScaleProtocolBase.js';
import { keepSign } from '../Fixes/Fix03KeepSign.js';
import type { ScaleFix } from '../Fixes/ScaleFixes.js';

const PACKET_LENGTH = 19;
const STATUSES = ['ST', 'US', 'OL'];
const TYPES = ['GS', 'NT', 'TR'];
const SIGNS = ['+', '-'];
const INVALID: Interpretation = { code: -9, kgText: null };

/**
 * Formats Fm1, Fm2 and Fm9 of the indicator manual (not a model): `ST,GS,+  300.00  kg`.
 * Only the last packet counts. The sign is ignored for a stable weight (unless FIX-03 is on).
 */
export function parseFm1Fm2Fm9(text: string, separator: NumberSeparator, fixes: ReadonlySet<ScaleFix>): Interpretation {
  const all = trim(text);
  const packet = trim(copy(all, posLast('\n', all) + 1, PACKET_LENGTH));
  const status = copy(packet, 1, 2);
  const sign = copy(packet, 7, 1);
  if (packet.length !== PACKET_LENGTH || !STATUSES.includes(status) || !TYPES.includes(copy(packet, 4, 2)) || !SIGNS.includes(sign)) {
    return INVALID;
  }

  switch (status) {
    case 'US':
      return { code: -1, kgText: null };
    case 'OL':
      return { code: sign === '-' ? -2 : -10, kgText: null };
    default:
      return keepSign(fixes, parseKg(swapSeparator(copy(packet, 8, 8), separator), separator) ?? { code: 0, kgText: null }, sign);
  }
}
