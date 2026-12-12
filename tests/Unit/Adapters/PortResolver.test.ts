import { describe, expect, it } from 'vitest';
import { PortResolver } from '../../../src/Adapters/PortResolver.js';

describe('PortResolver', () => {
  it.each([
    ['COM3', { kind: 'serial', path: 'COM3', id: 'COM3' }],
    [' com12 ', { kind: 'serial', path: 'COM12', id: 'COM12' }],
    ['\\\\.\\COM3', { kind: 'serial', path: '\\\\.\\COM3', id: 'COM3' }],
    ['\\\\.\\com15', { kind: 'serial', path: '\\\\.\\COM15', id: 'COM15' }],
    ['/dev/ttyUSB0', { kind: 'serial', path: '/dev/ttyUSB0', id: '/dev/ttyUSB0' }],
    ['/dev/ttyS1', { kind: 'serial', path: '/dev/ttyS1', id: '/dev/ttyS1' }],
    ['TCP:192.168.0.50:4001', { kind: 'tcp', path: '192.168.0.50:4001', id: 'TCP:192.168.0.50:4001', host: '192.168.0.50', tcpPort: 4001 }],
    ['tcp:Balanca.Local:9100', { kind: 'tcp', path: 'balanca.local:9100', id: 'TCP:balanca.local:9100', host: 'balanca.local', tcpPort: 9100 }],
    ['TCP:[::1]:4001', { kind: 'tcp', path: '[::1]:4001', id: 'TCP:[::1]:4001', host: '::1', tcpPort: 4001 }],
    ['TCP:[FE80::1]:23', { kind: 'tcp', path: '[fe80::1]:23', id: 'TCP:[fe80::1]:23', host: 'fe80::1', tcpPort: 23 }],
    ['SIM:toledo', { kind: 'sim', path: 'toledo', id: 'SIM:toledo' }],
    ['sim:Filizola', { kind: 'sim', path: 'filizola', id: 'SIM:filizola' }],
  ])('%s', (input, expected) => {
    expect(PortResolver.resolve(input)).toEqual(expected);
  });

  it('COM3 and \\\\.\\COM3 share the queue key', () => {
    expect(PortResolver.resolve('\\\\.\\COM3').id).toBe(PortResolver.resolve('com3').id);
  });

  it.each(['', '   ', 'COM', 'COMX', 'LPT1', 'FILE:peso.txt', 'BTH:00:11', 'TCP:', 'TCP:host', 'TCP::4001', 'TCP:host:0', 'TCP:host:70000', 'TCP:host:abc', 'TCP:::1:4001', 'TCP:[::1]', 'TCP:[::1:4001', 'SIM:', 'SIM:  ', 'balanca'])(
    'invalid %j = PORT_INVALID',
    (input) => {
      expect(() => PortResolver.resolve(input)).toThrow(expect.objectContaining({ code: 'PORT_INVALID' }));
    },
  );
});
