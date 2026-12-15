// Entrada do navegador: tudo da entrada pura, mais a sessão e o transporte Web Serial. Nada de Node (sem ScaleLib, TCP e serialport).
import type { ScaleBridge } from './Facade/BridgeValidator.js';
import { parseBridge } from './Facade/BridgeValidator.js';
import { ScaleConfigException } from './Exceptions/ScaleConfigException.js';
import { ScaleSession } from './Facade/ScaleSession.js';
import type { ScaleTransport } from './Adapters/Base/ScaleTransport.js';
import { WebSerialTransport, type WebSerialPortLike } from './Adapters/WebSerial/WebSerialTransport.js';

export * from './protocol.js';
export { ScaleSession, type ScaleReadOptions, type ScaleSessionStatus, type ScaleStableOptions, type ScaleWatchOptions } from './Facade/ScaleSession.js';
export { parseBridge, type ScaleBridge, type ScaleConfig, type ScaleLogger, type ScaleLogLevel, type ScaleTimeouts } from './Facade/BridgeValidator.js';
export type { ScaleTransport } from './Adapters/Base/ScaleTransport.js';
export type { ScaleHandshake, SerialSettings } from './Adapters/Serial/SerialTransport.js';
export { WebSerialTransport, type WebSerialPortLike } from './Adapters/WebSerial/WebSerialTransport.js';
export { MemoryTransport, type MemoryAnswer } from './Adapters/Memory/MemoryTransport.js';

/** `ScaleLib.make` do navegador: o transporte vem sempre do app (`bridge.transport`). Não abre a porta. */
export function makeScale(bridge: ScaleBridge): ScaleSession {
  if (!bridge.transport) throw new ScaleConfigException({ reason: 'No navegador a balança precisa do transporte (WebSerialTransport).' });
  const config = parseBridge(bridge);
  return new ScaleSession(config, bridge.transport);
}

/**
 * Balança numa porta da Web Serial. A serial do transporte sai do bridge já com o padrão do modelo (`parseBridge`),
 * por isso o app passa só o que mudou em `bridge.serial`.
 */
export function makeWebSerialScale(port: WebSerialPortLike, bridge: Omit<ScaleBridge, 'port' | 'transport'>, id?: string): ScaleSession {
  // o transporte depende da serial resolvida: valida com um marcador e monta o de verdade em seguida
  const config = parseBridge({ ...bridge, transport: {} as ScaleTransport });
  const transport = new WebSerialTransport(port, config.serial, id);
  return new ScaleSession({ ...config, transport }, transport);
}
