import { copy, pos, posLast } from '../Base/CompatNumber.js';
import { LF, lastComplete, lines, untilLf, type FrameReader } from '../Base/FrameReaders.js';
import type { ScaleFix } from './ScaleFixes.js';

const twoLines = lines(2, LF);
const lastLine = lastComplete(untilLf);

/** FIX-08: one line is enough (the last complete one). Without it the WT1000 waits for two. */
export function weightechFrame(fixes: ReadonlySet<ScaleFix>): FrameReader {
  return fixes.has('FIX-08') ? lastLine : twoLines;
}

/** FIX-08: the frame starts at the last line. Without it only after the 1st LF, so a single frame gives 0. */
export function weightechFrameStart(fixes: ReadonlySet<ScaleFix>, r: string): number {
  if (!fixes.has('FIX-08')) return pos('\n', r) + 1;
  const body = r.endsWith('\n') ? copy(r, 1, r.length - 1) : r;
  return posLast('\n', body) + 1;
}

/** FIX-08: the WT3000 ABS sends `US` when moving. Without it only a `1` (never sent) is unstable. */
export function weightechUsUnstable(fixes: ReadonlySet<ScaleFix>, text: string): boolean {
  return fixes.has('FIX-08') && copy(text, 1, 2) === 'US';
}
