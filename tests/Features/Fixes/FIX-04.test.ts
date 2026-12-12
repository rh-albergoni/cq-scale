import { describe, expect, it } from 'vitest';
import { MemoryTransport } from '../../../src/Adapters/Memory/MemoryTransport.js';
import { ScaleLib } from '../../../src/Facade/ScaleLib.js';
import { createProtocol } from '../../../src/Protocol/Base/ProtocolFactory.js';
import { bytesToHex, loadCompatCase } from '../../Support/compatCase.js';

const INVALID_CONFIG = expect.objectContaining({ code: 'INVALID_CONFIG' });

describe('FIX-04: a price per kg over 9.999,99 is refused', () => {
  it('golden 13: 12345,67 is cut to its first 6 digits in compat, refused in recommended', () => {
    const c = loadCompatCase('13-toledo-preco-grande');
    expect(bytesToHex(createProtocol('toledo', { profile: 'compat' }).pricePerKgRequest(c.pricePerKg!))).toBe(bytesToHex(c.requestBytes));
    expect(() => createProtocol('toledo').pricePerKgRequest(c.pricePerKg!)).toThrow(INVALID_CONFIG);
    expect(() => createProtocol('toledo').pricePerKgRequest(c.pricePerKg!)).toThrow(/vai até 9\.999,99/);
  });

  it('9.999,99 still fits, a price that rounds to 10.000,00 does not', () => {
    expect(bytesToHex(createProtocol('ramuza').pricePerKgRequest(9999.99))).toBe('02 39 39 39 39 39 39 03');
    expect(() => createProtocol('ramuza').pricePerKgRequest(9999.995)).toThrow(INVALID_CONFIG);
  });

  it('the session refuses it before writing to the port', async () => {
    const transport = new MemoryTransport([]);
    await expect(ScaleLib.make({ model: 'toledo', transport }).sendPricePerKg(12345.67)).rejects.toThrow(INVALID_CONFIG);
    expect(transport.written).toEqual([]);
  });
});
