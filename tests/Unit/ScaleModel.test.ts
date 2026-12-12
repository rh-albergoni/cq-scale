import { describe, expect, it } from 'vitest';
import { ScaleModel, ScaleModels, fromCompatName, fromOrdinal, listModels } from '../../src/Protocol/ScaleModel.js';

// coluna Pedido da matriz de modelos, em hex, por ordinal (vazio = contínua, sem pedido)
const REQUEST_BY_ORDINAL: Record<number, string> = {
  7: '50',
  9: '57',
  11: '',
  17: '',
  26: '',
  32: '05443035',
  33: '',
  34: '7b52577d',
  35: '04',
};
const hex = (bytes: readonly number[]) => bytes.map((b) => b.toString(16).padStart(2, '0')).join('');

describe('ScaleModel registry', () => {
  const models = listModels();

  it('has 40 models with ordinals 0..39 and no gap', () => {
    expect(Object.values(ScaleModel)).toHaveLength(40);
    expect(models.map((m) => m.ordinal)).toEqual([...Array(40).keys()]);
    expect(new Set(models.map((m) => m.model))).toEqual(new Set(Object.values(ScaleModel)));
  });

  it('indexes the registry by stable name', () => {
    for (const info of models) expect(ScaleModels[info.model]).toBe(info);
  });

  it('has a unique compatName', () => {
    expect(new Set(models.map((m) => m.compatName)).size).toBe(40);
  });

  it('keeps the repeated compat labels', () => {
    expect([ScaleModels.none.compatLabel, ScaleModels.generic.compatLabel]).toEqual(['Generica', 'Generica']);
    expect([ScaleModels.urano.compatLabel, ScaleModels['urano-pop'].compatLabel]).toEqual(['Urano', 'Urano']);
  });

  it('maps old names and ordinals to the stable name', () => {
    expect(fromCompatName('balToledo')).toBe('toledo');
    expect(fromOrdinal(2)).toBe('toledo');
    expect(fromOrdinal(39)).toBe('ramuza');
  });

  it('returns undefined for unknown names without throwing', () => {
    expect(fromCompatName('balNada')).toBeUndefined();
    expect(fromCompatName('toledo')).toBeUndefined();
    expect(fromOrdinal(40)).toBeUndefined();
    expect(fromOrdinal(-1)).toBeUndefined();
  });

  it('asks with the bytes of the model matrix', () => {
    for (const info of models) {
      expect(hex(info.request), info.model).toBe(REQUEST_BY_ORDINAL[info.ordinal] ?? '05');
      expect(info.continuous, info.model).toBe(info.request.length === 0);
    }
  });

  it('changes serial defaults only where the dossier says', () => {
    const changed = models.filter((m) => m.serialDefaults.baudRate !== 9600 || m.serialDefaults.flowControl !== 'none');
    expect(changed.map((m) => [m.model, m.serialDefaults.baudRate, m.serialDefaults.flowControl])).toEqual([
      ['filizola', 2400, 'none'],
      ['lider', 2400, 'none'],
      ['precision', 1200, 'none'],
      ['lenke-lk2500', 9600, 'xon-xoff'],
    ]);
  });

  it('only Toledo and Ramuza send price per kg and self-checkout commands', () => {
    const withFeatures = models.filter((m) => Object.values(m.features).some(Boolean)).map((m) => m.model);
    expect(withFeatures).toEqual(['toledo', 'ramuza']);
  });

  it('cannot be changed by a consumer', () => {
    expect(Object.isFrozen(ScaleModels.toledo.request)).toBe(true);
    expect(Object.isFrozen(ScaleModels.toledo)).toBe(true);
  });
});
