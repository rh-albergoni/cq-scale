import type { ScaleErrorCode } from '../Protocol/ScaleErrorCode.js';
import { ScaleMessages, formatMessage, type ScaleMessageParams } from '../Protocol/ScaleMessages.js';

/** Root of every error thrown by the package. Only config and port problems throw, a failed reading never does. */
export class ScaleException extends Error {
  override name = 'ScaleException';
  readonly code: ScaleErrorCode;
  readonly params: ScaleMessageParams;

  constructor(code: ScaleErrorCode, params: ScaleMessageParams = {}, cause?: unknown) {
    super(formatMessage(ScaleMessages.errors[code], params), cause === undefined ? undefined : { cause });
    this.code = code;
    this.params = params;
  }
}
