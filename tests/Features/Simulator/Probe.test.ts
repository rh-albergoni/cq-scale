import { describe, expect, it } from 'vitest';
import { listModels, type ScaleModel } from '../../../src/Protocol/ScaleModel.js';
import { probeModels } from '../../../src/Protocol/Simulator/Probe.js';
import { ScaleResponder } from '../../../src/Protocol/Simulator/ScaleResponder.js';
import { hexToBytes } from '../../Support/compatCase.js';

/** Read a position the probe does not know, so their own answer reads 0 (still `ok`). */
const NEEDS_POSITION: ScaleModel[] = ['none', 'generic', 'marte', 'libratek'];

describe('probeModels', () => {
  it.each(listModels().map(({ model }) => model))('%s: its own answer lists it as ok', (model) => {
    const matches = probeModels(ScaleResponder.for(model).respond({ kg: 2 }));
    const own = matches.find((match) => match.model === model);
    expect(own?.reading.status).toBe('ok');
    if (!NEEDS_POSITION.includes(model)) expect(own?.reading.kg).not.toBe(0);
  });

  it('a Toledo B answer: Toledo is listed with the weight, models that found a weight come first', () => {
    const matches = probeModels(hexToBytes('02 30 31 32 35 30 03'));
    expect(matches.find((m) => m.model === 'toledo')?.reading).toMatchObject({ status: 'ok', kg: 1.25, kgText: '1.250' });
    const firstZero = matches.findIndex((m) => m.reading.kg === 0);
    expect(firstZero).toBeGreaterThan(0);
    expect(matches.slice(firstZero).every((m) => m.reading.kg === 0)).toBe(true);
  });

  it('lists only ok readings', () => {
    const matches = probeModels(ScaleResponder.for('toledo').respond({ state: 'unstable' }));
    expect(matches.every((m) => m.reading.status === 'ok')).toBe(true);
    expect(matches.some((m) => m.model === 'toledo')).toBe(false);
  });

  it('every model starts fresh: sticky decimals of a previous probe do not leak', () => {
    // A frame with the 2 decimals bit on (golden 08)
    probeModels(hexToBytes('02 20 30 30 31 35 30 30 28 30 30 30 30 30 30 30 30 30 30 30 30 0D 4B'));
    expect(probeModels(hexToBytes('02 30 31 35 30 30 03')).find((m) => m.model === 'toledo')?.reading.kg).toBe(1.5);
  });

  it('nothing in, nothing out', () => {
    expect(probeModels(new Uint8Array(0))).toEqual([]);
  });

  it('takes the profile: half a Toledo frame is a weight only in compat (FIX-01)', () => {
    const raw = Uint8Array.from([0x02, ...new TextEncoder().encode('01500')]);
    const models = (profile?: 'compat' | 'recommended') => probeModels(raw, { profile }).map((m) => m.model);
    expect(models('compat')).toContain('toledo');
    expect(models('recommended')).not.toContain('toledo');
    expect(models()).toEqual(models('recommended'));
  });
});
