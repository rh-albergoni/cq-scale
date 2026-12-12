import type { ScaleMessageParams } from '../Protocol/ScaleMessages.js';
import { ScaleException } from './ScaleException.js';

export class ScaleConfigException extends ScaleException {
  override name = 'ScaleConfigException';

  constructor(params: ScaleMessageParams = {}, cause?: unknown) {
    super('INVALID_CONFIG', params, cause);
  }
}
