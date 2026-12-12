import { createProtocol } from '../Base/ProtocolFactory.js';
import { toReading } from '../Base/ReadingFactory.js';
import type { ScaleProfile } from '../Base/ScaleProtocolBase.js';
import { interpretIncomplete } from '../Fixes/Fix01CompleteFrame.js';
import { listModels, type ScaleModel } from '../ScaleModel.js';
import type { WeightReading } from '../WeightReading.js';
import { WeightStatus } from '../WeightStatus.js';

export interface ProbeOptions {
  /** The profile the session will use. Default `recommended`, like the session. */
  profile?: ScaleProfile;
}

export interface ProbeMatch {
  model: ScaleModel;
  reading: WeightReading;
}

/**
 * Which models read `raw` (an answer copied from the port) as `ok`. Sends nothing to the scale.
 * Models that found a weight come first: the ones that read 0 also read 0 from almost anything.
 */
export function probeModels(raw: Uint8Array, options: ProbeOptions = {}): ProbeMatch[] {
  if (raw.length === 0) return [];
  const at = Date.now();
  return listModels()
    .map(({ model }) => {
      // a new instance per model: sticky decimals of one never leak into another
      const protocol = createProtocol(model, { profile: options.profile });
      const frame = protocol.frame(raw)?.frame;
      const interpretation = frame === undefined ? interpretIncomplete(protocol, raw) : protocol.interpret(frame);
      return { model, reading: toReading(interpretation, frame ?? raw, true, at, { fixes: protocol.fixes }) };
    })
    .filter(({ reading }) => reading.status === WeightStatus.OK)
    .sort((a, b) => Number(b.reading.kg !== 0) - Number(a.reading.kg !== 0));
}
