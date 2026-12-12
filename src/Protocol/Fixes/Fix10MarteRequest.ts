import type { ScaleFix } from './ScaleFixes.js';

const ENQ = 0x05;

/** FIX-10: Marte gets only `D05`. Without it the ENQ goes first, like the original. */
export function marteRequest(fixes: ReadonlySet<ScaleFix>, request: Uint8Array): Uint8Array {
  return fixes.has('FIX-10') && request[0] === ENQ ? request.subarray(1) : request;
}
