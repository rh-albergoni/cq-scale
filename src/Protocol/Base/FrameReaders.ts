import type { FrameSplit } from './ScaleProtocolBase.js';

/** Pure: takes what arrived and returns the first complete frame and what is left, or `null` to wait for more. */
export type FrameReader = (buffer: Uint8Array) => FrameSplit | null;

export const STX = 0x02;
export const ETX = 0x03;
export const CR = 0x0d;
export const LF = 0x0a;

/** Frame = bytes `start` to `end` (exclusive), rest = what follows. `null` while `end` has not arrived. */
export function cut(buffer: Uint8Array, start: number, end: number): FrameSplit | null {
  return end > buffer.length ? null : { frame: buffer.slice(start, end), rest: buffer.slice(end) };
}

/** `open` up to the next `close`, both included, plus `trailing` bytes after it (a checksum). Bytes before `open` are dropped. */
export function delimited(open: number, close: number, trailing = 0): FrameReader {
  return (buffer) => {
    const start = buffer.indexOf(open);
    const end = start < 0 ? -1 : buffer.indexOf(close, start + 1);
    return end < 0 ? null : cut(buffer, start, end + 1 + trailing);
  };
}

/** Like `delimited`, but the frame is only what is between `open` and `close`. */
export function between(open: number, close: number): FrameReader {
  const reader = delimited(open, close);
  return (buffer) => {
    const split = reader(buffer);
    return split === null ? null : { frame: split.frame.subarray(1, -1), rest: split.rest };
  };
}

/** STX up to the next `terminator`, both included, plus `trailing` bytes after it (a checksum). Bytes before the STX are dropped. */
export function stxUntil(terminator: number, trailing = 0): FrameReader {
  return delimited(STX, terminator, trailing);
}

/** STX up to the next ETX, both included. Bytes before the STX are dropped. */
export const stxEtx = stxUntil(ETX);

/** STX up to the next CR, both included. Bytes before the STX are dropped. */
export const stxCr = stxUntil(CR);

/** STX up to the first ETX or CR, both included. Bytes before the STX are dropped. */
export const stxEtxOrCr: FrameReader = (buffer) => {
  const start = buffer.indexOf(STX);
  const end = start < 0 ? -1 : buffer.findIndex((byte, i) => i > start && (byte === ETX || byte === CR));
  return end < 0 ? null : cut(buffer, start, end + 1);
};

/** `count` lines, each up to its `terminator` (included). */
export function lines(count: number, terminator: number): FrameReader {
  return (buffer) => {
    let end = 0;
    for (let line = 0; line < count; line++) {
      const at = buffer.indexOf(terminator, end);
      if (at < 0) return null;
      end = at + 1;
    }
    return cut(buffer, 0, end);
  };
}

/** One line: everything up to the first CR, CR included. */
export const untilCr = lines(1, CR);

/** One line: everything up to the first LF, LF included (a CRLF line keeps both). */
export const untilLf = lines(1, LF);

/** Drops the `byte`s at the start (the LF a CRLF line leaves behind) and reads with `reader`. */
export function skipLeading(byte: number, reader: FrameReader): FrameReader {
  return (buffer) => {
    const start = buffer.findIndex((b) => b !== byte);
    return start < 0 ? null : reader(buffer.subarray(start));
  };
}

/** `length` bytes starting at the STX. Bytes before the STX are dropped. */
export function fixedLength(length: number): FrameReader {
  if (!Number.isInteger(length) || length < 1) throw new RangeError(`fixedLength needs a positive length, got ${length}`);
  return (buffer) => {
    const start = buffer.indexOf(STX);
    return start < 0 ? null : cut(buffer, start, start + length);
  };
}

/** Keeps reading with `reader` and returns the last complete frame. Its `rest` is the unfinished tail. */
export function lastComplete(reader: FrameReader): FrameReader {
  return (buffer) => {
    let last: FrameSplit | null = null;
    // every reader consumes at least one byte per frame, so the loop ends
    for (let next = reader(buffer); next !== null; next = reader(next.rest)) last = next;
    return last;
  };
}
