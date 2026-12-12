// Entrada pura: roda em qualquer JavaScript (navegador, worker), nada de Node aqui.
export {
  ScaleModel,
  ScaleModels,
  fromCompatName,
  fromOrdinal,
  listModels,
  type ScaleFeatures,
  type ScaleModelInfo,
  type ScaleReadMode,
  type ScaleSerialDefaults,
} from './Protocol/ScaleModel.js';
export { WeightStatus } from './Protocol/WeightStatus.js';
export type { WeightReading } from './Protocol/WeightReading.js';
export { ScaleErrorCode } from './Protocol/ScaleErrorCode.js';
export { ScaleMessages, formatMessage, type ScaleMessageParams } from './Protocol/ScaleMessages.js';
export { ScaleException } from './Exceptions/ScaleException.js';
export { ScaleConfigException } from './Exceptions/ScaleConfigException.js';
export { ScalePortException, type ScalePortErrorCode } from './Exceptions/ScalePortException.js';
export { ScaleDependencyException } from './Exceptions/ScaleDependencyException.js';
export { ScaleNotSupportedException } from './Exceptions/ScaleNotSupportedException.js';
export { ScaleCancelledException } from './Exceptions/ScaleCancelledException.js';
export { createProtocol } from './Protocol/Base/ProtocolFactory.js';
export { toReading, type ReadingOptions } from './Protocol/Base/ReadingFactory.js';
export { ScaleProtocolBase, type FrameSplit, type Interpretation, type ProtocolOptions, type ScaleProfile } from './Protocol/Base/ScaleProtocolBase.js';
export type { ScalePosition } from './Protocol/Base/GenericParser.js';
export * as FrameReaders from './Protocol/Base/FrameReaders.js';
export { ScaleResponder, type SimulatorScenario, type SimulatorState } from './Protocol/Simulator/ScaleResponder.js';
export { SCALE_FIXES, type ScaleFix, type ScaleFixOverrides } from './Protocol/Fixes/ScaleFixes.js';
export { probeModels, type ProbeMatch, type ProbeOptions } from './Protocol/Simulator/Probe.js';
