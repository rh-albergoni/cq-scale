import { describe, expect, it } from 'vitest';
import { ScaleLib } from '../../../src/Facade/ScaleLib.js';
import { createProtocol } from '../../../src/Protocol/Base/ProtocolFactory.js';
import { describeFixes, resolveFixes, SCALE_FIXES } from '../../../src/Protocol/Fixes/ScaleFixes.js';

const RECOMMENDED = ['FIX-01', 'FIX-03', 'FIX-04', 'FIX-05', 'FIX-06', 'FIX-07', 'FIX-08', 'FIX-09'];

describe('fix mechanism', () => {
  it('compat turns nothing on, recommended turns on everything but FIX-02 and FIX-10', () => {
    expect([...resolveFixes('compat')]).toEqual([]);
    expect([...resolveFixes('recommended')]).toEqual(RECOMMENDED);
  });

  it('FIX-02 has an id but no profile turns it on: the parser never throws in any profile', () => {
    expect(SCALE_FIXES).toContain('FIX-02');
    expect(resolveFixes('recommended').has('FIX-02')).toBe(false);
  });

  it('turns single fixes on or off over the profile', () => {
    expect([...resolveFixes('recommended', { 'FIX-05': false })]).toEqual(RECOMMENDED.filter((id) => id !== 'FIX-05'));
    expect(resolveFixes('recommended', { 'FIX-10': true }).has('FIX-10')).toBe(true);
    expect([...resolveFixes('compat', { 'FIX-03': true })]).toEqual(['FIX-03']);
    expect([...resolveFixes('recommended', { 'FIX-05': undefined })]).toEqual(RECOMMENDED);
  });

  it('an unknown id or a value that is not true or false is a config error', () => {
    expect(() => resolveFixes('compat', { 'FIX-99': true } as never)).toThrow(expect.objectContaining({ code: 'INVALID_CONFIG' }));
    expect(() => resolveFixes('compat', { 'FIX-03': 'yes' } as never)).toThrow(expect.objectContaining({ code: 'INVALID_CONFIG' }));
    expect(() => ScaleLib.make({ model: 'toledo', port: 'SIM:toledo', fixes: { 'FIX-99': true } as never })).toThrow(expect.objectContaining({ code: 'INVALID_CONFIG' }));
  });

  it('recommended is the default of createProtocol and of the session', () => {
    expect([...createProtocol('toledo').fixes]).toEqual(RECOMMENDED);
    expect([...createProtocol('toledo', { profile: 'compat' }).fixes]).toEqual([]);
  });

  it('the docs table has one row per fix, with its default, summary and case', () => {
    const rows = describeFixes();
    expect(rows.map((r) => r.id)).toEqual([...SCALE_FIXES]);
    expect(rows).toHaveLength(10);
    expect(Object.fromEntries(rows.map((r) => [r.id, r.defaultOn]))).toMatchObject({ 'FIX-02': 'always', 'FIX-04': 'recommended', 'FIX-10': 'off' });
    for (const row of rows) {
      expect(row.summary).not.toBe('');
      expect(row.testCase).not.toBe('');
      expect(`${row.summary} ${row.testCase}`).not.toContain(';');
    }
  });
});
