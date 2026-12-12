import { copy, pos, posFrom, posLast, toText } from '../Base/CompatNumber.js';
import { CR, cut, ETX, lastComplete, STX, type FrameReader } from '../Base/FrameReaders.js';
import { INTEGER_DECIMALS, parseWeightField } from '../Base/GenericParser.js';
import type { FrameSplit, Interpretation } from '../Base/ScaleProtocolBase.js';
import { SELF_CHECKOUT_LETTERS, SelfCheckout } from '../Base/SelfCheckout.js';
import { A_CR_OFFSET, interpretAFrame } from '../Fixes/Fix05ToledoStatusBits.js';

const STX_CHAR = '\x02';
const ETX_CHAR = '\x03';
const CR_CHAR = '\r';
const DLE = 0x10;

const TWO_DECIMALS = 2;
const TWO_DECIMALS_BIT = 0x08;

// Offsets counted from the STX, as in the frame layouts
const ETH_ETX_OFFSET = 60;
const P03_LENGTH = 17;
const P03_CR_OFFSET = 16;

/** Toledo (Prix, 9098, Self-Checkout): formats A, B, C, P03 and Ethernet, told apart by the frame itself. */
export class Toledo extends SelfCheckout {
  /** Implied decimals of an integer weight. An A or P03 frame with the bit on switches to 2 and it sticks. */
  private decimals = INTEGER_DECIMALS;

  override frame(buffer: Uint8Array): FrameSplit | null {
    return lastToledoFrame(buffer);
  }

  override interpret(frame: Uint8Array): Interpretation {
    const r = toText(frame);
    if (this.fixes.has('FIX-05')) {
      // the first STX wins (a checksum 02 fools the last), the last covers half a frame before it, so the A branch below never sticks
      const aFrame = interpretAFrame(r, pos(STX_CHAR, r), this.decimalSeparator) ?? interpretAFrame(r, posLast(STX_CHAR, r), this.decimalSeparator);
      if (aFrame !== null) return aFrame;
    }

    const field = this.fixWeightText(this.weightField(r));
    if (field === '') return { code: 0, kgText: null };
    return parseWeightField(field, this.decimals, this.decimalSeparator, SELF_CHECKOUT_LETTERS);
  }

  /** Finds the format (the order matters, it is how the scale is told apart) and cuts the weight field. */
  private weightField(r: string): string {
    const p = posLast(STX_CHAR, r);

    if (copy(r, p + 1, 2) === '02' && copy(r, p + ETH_ETX_OFFSET, 1) === ETX_CHAR) return copy(r, p + 6, 6);

    if (copy(r, p + A_CR_OFFSET, 1) === CR_CHAR) {
      // S2 is read at a fixed index, so it is right only when the STX is the first byte
      this.stickTwoDecimals(copy(r, 9, 1));
      return copy(r, p + 2, 6);
    }

    const etx = posFrom(ETX_CHAR, r, p + 1);
    if (etx > 0) return copy(r, p + 1, etx - p - 1);

    const p03 = p03Start(r);
    if (p03 !== null) {
      const frame = copy(r, p03, P03_LENGTH);
      // FIX-05: bit 3 is the increment, not the decimals
      if (!this.fixes.has('FIX-05')) this.stickTwoDecimals(copy(frame, 2, 1));
      return copy(frame, 5, 6);
    }

    // C: up to the CR, or everything when there is none
    const cr = posFrom(CR_CHAR, r, p + 1);
    const end = cr > 0 ? cr : r.length + 1;
    return copy(r, p + 1, end - p - 1).replaceAll('kg', '');
  }

  /** Never goes back to 3 decimals (the original only reset it when the model changed). */
  private stickTwoDecimals(status: string): void {
    if ((status.charCodeAt(0) & TWO_DECIMALS_BIT) !== 0) this.decimals = TWO_DECIMALS;
  }
}

/** Where the P03 frame starts, or `null`. Any 15 bytes without STX nor CR also pass, like the original. */
function p03Start(r: string): number | null {
  if (copy(r, 1, 1) === STX_CHAR && copy(r, 1 + P03_CR_OFFSET, 1) === CR_CHAR) return 1;
  const start = pos(STX_CHAR, r);
  const cr = posFrom(CR_CHAR, r, start + 1);
  const end = cr > 0 ? cr : r.length + 1;
  return end - start === P03_CR_OFFSET ? start : null;
}

/** STX up to the first ETX or CR. A (CR at offset 21) and Ethernet (DLE ETX) carry one checksum byte after it. */
// shortcut: a status byte equal to ETX/CR cuts A, P03 or Ethernet early and the optional P03 checksum stays in `rest`, revisit if a real scale shows it
const toledoFrame: FrameReader = (buffer) => {
  const start = buffer.indexOf(STX);
  if (start < 0) return null;
  for (let i = start + 1; i < buffer.length; i++) {
    const byte = buffer[i];
    if (byte !== ETX && byte !== CR) continue;
    const hasChecksum = byte === CR ? i - start === A_CR_OFFSET : buffer[i - 1] === DLE;
    return cut(buffer, start, hasChecksum ? i + 2 : i + 1);
  }
  return null;
};

const lastToledoFrame = lastComplete(toledoFrame);
