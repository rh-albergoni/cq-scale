import { describe, expect, it } from 'vitest';
import { createProtocol } from '../../../src/Protocol/Base/ProtocolFactory.js';
import { bytesToHex, loadCompatCase } from '../../Support/compatCase.js';

describe('FIX-10: Marte gets only D05', () => {
  it('golden 27: ENQ + D05 in compat and recommended, only D05 with the fix on by hand', () => {
    const golden = bytesToHex(loadCompatCase('27-marte').requestBytes);
    expect(golden).toBe('05 44 30 35');
    expect(bytesToHex(createProtocol('marte', { profile: 'compat' }).request())).toBe(golden);
    expect(bytesToHex(createProtocol('marte').request())).toBe(golden);
    expect(bytesToHex(createProtocol('marte', { fixes: { 'FIX-10': true } }).request())).toBe('44 30 35');
  });

  it('only the Marte loses the ENQ, a Marte that needs it is not known (não verificado)', () => {
    expect(bytesToHex(createProtocol('generic', { fixes: { 'FIX-10': true } }).request())).toBe(bytesToHex(createProtocol('generic').request()));
  });
});
