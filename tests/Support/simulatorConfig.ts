import type { ScalePosition } from '../../src/Protocol/Base/GenericParser.js';
import type { ScaleModel } from '../../src/Protocol/ScaleModel.js';

/** Models that read a configured position: without it they always read 0. */
export const POSITION: Partial<Record<ScaleModel, ScalePosition>> = {
  none: { start: 2, length: 5 },
  generic: { start: 2, length: 5 },
  marte: { start: 2, length: 5 },
  libratek: { start: 7, length: 9 },
};
