import type { ScaleTransport } from '../Adapters/Base/ScaleTransport.js';
import { SerialTransport } from '../Adapters/Serial/SerialTransport.js';
import { OptionalDeps } from '../Adapters/OptionalDeps.js';
import { SimulatorTransport } from '../Adapters/Simulator/SimulatorTransport.js';
import { TcpTransport } from '../Adapters/Tcp/TcpTransport.js';
import { ScaleDependencyException } from '../Exceptions/ScaleDependencyException.js';
import { listModels, type ScaleModel, type ScaleModelInfo } from '../Protocol/ScaleModel.js';
import { parseBridge, type ScaleBridge, type ScaleConfig } from './BridgeValidator.js';
import { ScaleSession } from './ScaleSession.js';

/** One serial port for the port select. Fields the system does not know come as `undefined`. */
export interface ScalePortInfo {
  path: string;
  manufacturer?: string;
  vendorId?: string;
  productId?: string;
  /** Windows name, like `USB-SERIAL CH340 (COM3)`. */
  friendlyName?: string;
}

type SerialPortList = { SerialPort?: { list?: () => Promise<ScalePortInfo[]> } };

/** Entry point of the Node side. `make` checks the config and never opens the port. */
export const ScaleLib = {
  make(bridge: ScaleBridge): ScaleSession {
    const config = parseBridge(bridge);
    return new ScaleSession(config, createTransport(config));
  },

  /** Every model in ordinal order, for a select. */
  models(): readonly Readonly<ScaleModelInfo>[] {
    return listModels();
  },

  /** Serial ports the system sees. Never opens one: opening would take the port from another program. */
  async listPorts(options: { deps?: { serialport?: unknown } } = {}): Promise<ScalePortInfo[]> {
    const mod = (await OptionalDeps.load('serialport', 'a lista de portas', options.deps?.serialport)) as SerialPortList;
    const list = mod.SerialPort?.list;
    if (typeof list !== 'function') {
      throw new ScaleDependencyException({ pkg: 'serialport', feature: 'a lista de portas', reason: 'SerialPort.list não existe' }, undefined, 'DEPENDENCY_LOAD_FAILED');
    }
    const ports = await list.call(mod.SerialPort);
    return ports.map(({ path, manufacturer, vendorId, productId, friendlyName }) => ({ path, manufacturer, vendorId, productId, friendlyName }));
  },
};

function createTransport(config: ScaleConfig): ScaleTransport {
  const { port } = config;
  if (port === null) return config.transport!;
  switch (port.kind) {
    case 'serial':
      return new SerialTransport(port.id, port.path, config.serial, config.deps.serialport);
    case 'tcp':
      return new TcpTransport(port.id, port.host!, port.tcpPort!, config.timeouts.connectMs);
    case 'sim':
      return new SimulatorTransport(port.path as ScaleModel, { id: port.id });
  }
}
