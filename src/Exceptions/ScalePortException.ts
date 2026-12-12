import type { ScaleMessageParams } from '../Protocol/ScaleMessages.js';
import { ScaleException } from './ScaleException.js';

export type ScalePortErrorCode = 'PORT_NOT_FOUND' | 'PORT_BUSY' | 'PORT_INVALID' | 'PORT_CLOSED';

export class ScalePortException extends ScaleException {
  override name = 'ScalePortException';

  constructor(code: ScalePortErrorCode, params: ScaleMessageParams = {}, cause?: unknown) {
    super(code, params, cause);
  }
}
