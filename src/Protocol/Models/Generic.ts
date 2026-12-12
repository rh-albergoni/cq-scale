import { ScaleProtocolBase } from '../Base/ScaleProtocolBase.js';
import { marteRequest } from '../Fixes/Fix10MarteRequest.js';

/** Weight at a configured position. Serves `none`, `generic` and `marte` (the request comes from the registry). */
export class Generic extends ScaleProtocolBase {
  override request(): Uint8Array {
    const request = super.request();
    return this.info.model === 'marte' ? marteRequest(this.fixes, request) : request;
  }
}
