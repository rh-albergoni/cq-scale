// Entrada Node: tudo da entrada pura, mais fachada e transportes.
export * from './protocol.js';
export { ScaleLib, type ScalePortInfo } from './Facade/ScaleLib.js';
export { ScaleSession, type ScaleReadOptions, type ScaleSessionStatus, type ScaleStableOptions, type ScaleWatchOptions } from './Facade/ScaleSession.js';
export {
  parseBridge,
  type ScaleBridge,
  type ScaleConfig,
  type ScaleLogger,
  type ScaleLogLevel,
  type ScaleTimeouts,
} from './Facade/BridgeValidator.js';
export type { ScaleTransport } from './Adapters/Base/ScaleTransport.js';
export { PortResolver, type ResolvedPort, type ScalePortKind } from './Adapters/PortResolver.js';
export { SerialTransport, type ScaleHandshake, type SerialSettings } from './Adapters/Serial/SerialTransport.js';
export { TcpTransport } from './Adapters/Tcp/TcpTransport.js';
export { MemoryTransport, type MemoryAnswer } from './Adapters/Memory/MemoryTransport.js';
export { SimulatorTransport, type SimulatorOptions } from './Adapters/Simulator/SimulatorTransport.js';
