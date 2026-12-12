import type { ScaleMessageParams } from '../Protocol/ScaleMessages.js';
import { ScaleException } from './ScaleException.js';

export class ScaleNotSupportedException extends ScaleException {
  override name = 'ScaleNotSupportedException';

  constructor(params: ScaleMessageParams = {}, cause?: unknown) {
    super('NOT_SUPPORTED', params, cause);
  }
}
