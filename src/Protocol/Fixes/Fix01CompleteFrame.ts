import { ScaleProtocolBase, type Interpretation } from '../Base/ScaleProtocolBase.js';

const NOT_A_FRAME: Interpretation = { code: -9, kgText: null };

/** The model says where its frame ends (STX..ETX, CR, fixed length). Without it, all that arrived is the frame. */
export function knowsFrameEnd(protocol: ScaleProtocolBase): boolean {
  return protocol.frame !== ScaleProtocolBase.prototype.frame;
}

/**
 * Bytes that never made a complete frame (half a frame, garbage). FIX-01: invalid, never read as a weight.
 * Without it they go to the parser as they came, like the original.
 */
export function interpretIncomplete(protocol: ScaleProtocolBase, raw: Uint8Array): Interpretation {
  return protocol.fixes.has('FIX-01') && knowsFrameEnd(protocol) ? NOT_A_FRAME : protocol.interpret(raw);
}
