import type { ScaleMessageParams } from '../Protocol/ScaleMessages.js';
import { ScaleException } from './ScaleException.js';

export class ScaleDependencyException extends ScaleException {
  override name = 'ScaleDependencyException';

  /** `DEPENDENCY_LOAD_FAILED`: installed but did not load (native binary of another Node or Electron). */
  constructor(params: ScaleMessageParams = {}, cause?: unknown, code: 'DEPENDENCY_MISSING' | 'DEPENDENCY_LOAD_FAILED' = 'DEPENDENCY_MISSING') {
    super(code, params, cause);
  }
}
