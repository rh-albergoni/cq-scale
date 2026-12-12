import type { ScaleMessageParams } from '../Protocol/ScaleMessages.js';
import { ScaleException } from './ScaleException.js';

export class ScaleCancelledException extends ScaleException {
  override name = 'ScaleCancelledException';

  constructor(params: ScaleMessageParams = {}, cause?: unknown) {
    super('CANCELLED', params, cause);
  }
}
