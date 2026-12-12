import { describe, expect, it } from 'vitest';
import { MemoryTransport } from '../../../src/Adapters/Memory/MemoryTransport.js';
import { parseBridge, type ScaleBridge } from '../../../src/Facade/BridgeValidator.js';

const invalid = (bridge: ScaleBridge) => {
  try {
    parseBridge(bridge);
  } catch (error) {
    return error as { code: string; message: string };
  }
  throw new Error('expected INVALID_CONFIG');
};

describe('parseBridge', () => {
  it('fills the model defaults', () => {
    const config = parseBridge({ model: 'filizola', port: 'COM3' });
    expect(config.serial).toEqual({ baudRate: 2400, dataBits: 8, parity: 'none', stopBits: 1, handshake: 'none' });
    expect(config).toMatchObject({ profile: 'recommended', timeouts: { readMs: 1000, connectMs: 3000 }, divisor: 1, minKg: 0 });
    expect(config.port).toEqual({ kind: 'serial', path: 'COM3', id: 'COM3' });
  });

  it('turns the model flow control into the handshake', () => {
    expect(parseBridge({ model: 'lenke-lk2500', port: 'COM1' }).serial.handshake).toBe('xon-xoff');
  });

  it('what the app passes wins over the defaults', () => {
    const config = parseBridge({
      model: 'toledo',
      port: 'TCP:10.0.0.5:4001',
      serial: { baudRate: 4800, handshake: 'dtr-dsr' },
      profile: 'recommended',
      timeouts: { readMs: 500 },
      divisor: 1000,
      minKg: 0.05,
      position: { start: 2, length: 5 },
    });
    expect(config.serial).toMatchObject({ baudRate: 4800, handshake: 'dtr-dsr', dataBits: 8 });
    expect(config).toMatchObject({ profile: 'recommended', timeouts: { readMs: 500, connectMs: 3000 }, divisor: 1000, minKg: 0.05 });
    expect(config.port?.kind).toBe('tcp');
  });

  it('a transport from the app needs no port', () => {
    const transport = new MemoryTransport();
    const config = parseBridge({ model: 'toledo', transport });
    expect(config.port).toBeNull();
    expect(config.transport).toBe(transport);
  });

  it('lists every problem in one INVALID_CONFIG', () => {
    const error = invalid({
      model: 'nope' as never,
      serial: { baudRate: 300, dataBits: 6 as never, parity: 'x' as never, stopBits: 3 as never, handshake: 'y' as never },
      profile: 'z' as never,
      timeouts: { readMs: 0 },
      divisor: 3,
      minKg: -1,
    });
    expect(error.code).toBe('INVALID_CONFIG');
    for (const piece of ['modelo nope', 'porta', 'velocidade 300', 'bits de dados', 'paridade x', 'bit de parada', 'controle de fluxo y', 'perfil z', 'tempos', 'divisor', 'peso mínimo']) {
      expect(error.message).toContain(piece);
    }
    expect(error.message).not.toContain(';');
  });

  it.each([1200, 115200])('accepts baud %i', (baudRate) => {
    expect(parseBridge({ model: 'toledo', port: 'COM1', serial: { baudRate } }).serial.baudRate).toBe(baudRate);
  });

  it('a bad port text is PORT_INVALID', () => {
    expect(() => parseBridge({ model: 'toledo', port: 'LPT1' })).toThrow(expect.objectContaining({ code: 'PORT_INVALID' }));
  });
});
