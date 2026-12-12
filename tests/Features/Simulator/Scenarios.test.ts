import { describe, expect, it, vi } from 'vitest';
import { SimulatorTransport } from '../../../src/Adapters/Simulator/SimulatorTransport.js';
import { ScaleLib } from '../../../src/Facade/ScaleLib.js';
import { listModels, type ScaleModel } from '../../../src/Protocol/ScaleModel.js';
import { ScaleResponder, type SimulatorState } from '../../../src/Protocol/Simulator/ScaleResponder.js';
import type { WeightStatus } from '../../../src/Protocol/WeightStatus.js';
import { POSITION } from '../../Support/simulatorConfig.js';

const READ_MS = 300;
const ALL_STATES: SimulatorState[] = ['unstable', 'negative', 'overload', 'not-ready'];

/** States each format has (the `04` States column). */
const STATES: Record<ScaleModel, SimulatorState[]> = {
  none: ['unstable', 'negative', 'overload'],
  generic: ['unstable', 'negative', 'overload'],
  marte: ['unstable', 'negative', 'overload'],
  filizola: ['unstable', 'negative', 'overload'],
  toledo: ['unstable', 'negative', 'overload', 'not-ready'],
  'toledo-2090': ['unstable', 'negative', 'overload'],
  'toledo-2180': ['unstable', 'negative'],
  'toledo-ti420': ['unstable', 'negative'],
  urano: ['unstable', 'negative'],
  'urano-udc': ['unstable', 'negative'],
  lucastec: ['unstable', 'negative'],
  magna: ['negative'],
  digitron: ['unstable', 'negative', 'overload'],
  'digitron-ul': ['unstable', 'negative', 'overload'],
  magellan: ['unstable', 'negative', 'overload'],
  'urano-pop': ['unstable', 'negative'],
  lider: ['unstable'],
  rinnert: ['unstable', 'negative', 'overload'],
  muller: ['unstable'],
  saturno: ['unstable', 'negative', 'overload'],
  afts: ['unstable', 'negative', 'overload'],
  libratek: ['unstable', 'overload'],
  micheletti: [],
  alfa: ['unstable', 'negative', 'overload'],
  'toledo-9091': [],
  'weightech-wt1000': ['unstable'],
  'marel-cg62xl': ['unstable', 'negative', 'overload'],
  'weightech-wt3000-abs': ['unstable'],
  'toledo-2090n': ['unstable', 'negative', 'overload'],
  'toledo-bcs21': ['unstable', 'negative'],
  precision: ['unstable', 'negative', 'not-ready'],
  'libratek-wt3000ir': ['unstable', 'negative', 'overload'],
  'weightech-wt27r-eth': ['unstable', 'negative', 'overload'],
  capital: [],
  'lenke-lk2500': ['unstable', 'negative'],
  'weigh-tru-test': ['unstable'],
  siciliano: ['negative'],
  trentin: ['overload', 'not-ready'],
  'weightech-wt3000ir-abs': ['unstable', 'negative', 'overload'],
  ramuza: ['unstable', 'negative', 'overload', 'not-ready'],
};

/**
 * The scale sends the state but the parser does not tell it apart even in recommended: the reading says something else.
 * 2090 `x`, Saturno `O` and WT3000 ABS `US` left this list with FIX-06 and FIX-08 (compat still misses them).
 */
const PARSER_MISSES: Partial<Record<ScaleModel, Partial<Record<SimulatorState, WeightStatus>>>> = {
  // the generic parser reads the number at 7/9 and ignores `US` and `OL`
  libratek: { unstable: 'ok', overload: 'ok' },
  // `G` (waiting) reads 0
  precision: { 'not-ready': 'ok' },
};

const simulated = (model: ScaleModel) =>
  ScaleLib.make({ model, port: `SIM:${model}`, position: POSITION[model], timeouts: { readMs: READ_MS } });

describe('Simulator scenarios', () => {
  it.each(listModels().map(({ model }) => model))('%s: the states of its format, through the session', async (model) => {
    expect(ScaleResponder.for(model).states.sort()).toEqual([...STATES[model]].sort());
    const scale = simulated(model);
    try {
      for (const state of STATES[model]) {
        scale.simulator!.setScenario({ state });
        const expected = PARSER_MISSES[model]?.[state] ?? state;
        expect((await scale.read()).status, state).toBe(expected);
      }
      for (const state of ALL_STATES.filter((s) => !STATES[model].includes(s))) {
        expect(() => scale.simulator!.setScenario({ state })).toThrow(expect.objectContaining({ code: 'NOT_SUPPORTED' }));
      }
      scale.simulator!.setScenario({ kg: 2 });
      expect(await scale.read()).toMatchObject({ status: 'ok', kg: 2 });
    } finally {
      await scale.close();
    }
  });

  it('readStable: unstable, then stable, returns the stable weight', async () => {
    const scale = ScaleLib.make({ model: 'toledo', port: 'SIM:toledo' });
    const simulator = scale.simulator!;
    simulator.setScenario({ state: 'unstable', kg: 1.2 });
    const settles = setTimeout(() => simulator.setScenario({ kg: 1.25 }), 30);
    try {
      expect(await scale.readStable({ samples: 2 })).toMatchObject({ status: 'ok', kg: 1.25, kgText: '1.250' });
    } finally {
      clearTimeout(settles);
      await scale.close();
    }
  });

  it('split: the answer comes in pieces and still reads whole', async () => {
    const transport = new SimulatorTransport('toledo', { scenario: { kg: 1.25 }, split: 3 });
    const chunks: Uint8Array[] = [];
    transport.onData((bytes) => chunks.push(bytes));
    const scale = ScaleLib.make({ model: 'toledo', transport });
    expect(await scale.read()).toMatchObject({ status: 'ok', kg: 1.25 });
    expect(chunks).toHaveLength(3);
    await scale.close();
  });

  it('delay: the answer waits delayMs', async () => {
    const scale = ScaleLib.make({ model: 'toledo', transport: new SimulatorTransport('toledo', { delayMs: 40 }) });
    const started = Date.now();
    expect((await scale.read()).status).toBe('ok');
    expect(Date.now() - started).toBeGreaterThanOrEqual(35);
    await scale.close();
  });

  it('silent: no-response', async () => {
    const scale = ScaleLib.make({ model: 'toledo', transport: new SimulatorTransport('toledo', { scenario: { silent: true } }), timeouts: { readMs: 50 } });
    expect((await scale.read()).status).toBe('no-response');
    await scale.close();
  });

  it('garbage: bytes arrive but they are not a frame', async () => {
    const scale = ScaleLib.make({ model: 'digitron', transport: new SimulatorTransport('digitron', { scenario: { garbage: true } }), timeouts: { readMs: 50 } });
    expect(await scale.read()).toMatchObject({ status: 'invalid', alive: true });
    await scale.close();
  });

  it('partial: half the frame arrives and the reading waits until the time runs out', async () => {
    const full = ScaleResponder.for('toledo').respond({ kg: 1.25 });
    const transport = new SimulatorTransport('toledo', { scenario: { partial: true, kg: 1.25 } });
    const scale = ScaleLib.make({ model: 'toledo', transport, timeouts: { readMs: 50 } });
    const reading = await scale.read();
    expect(reading.raw).toEqual(full.slice(0, Math.floor(full.length / 2)));
    expect(reading.kg).not.toBe(1.25);
    await scale.close();
  });

  it('a continuous model sends by itself while open and stops on close', async () => {
    const scale = simulated('lider');
    scale.simulator!.setScenario({ kg: 3.5 });
    expect(await scale.read()).toMatchObject({ status: 'ok', kg: 3.5 });
    await scale.close();
    const late: Uint8Array[] = [];
    scale.simulator!.onData((bytes) => late.push(bytes));
    // the timer itself must stop, not only the bytes: a live interval keeps the process up
    const respond = vi.spyOn(ScaleResponder.prototype, 'respond');
    await new Promise((resolve) => setTimeout(resolve, 150));
    expect(late).toEqual([]);
    expect(respond).not.toHaveBeenCalled();
    respond.mockRestore();
  });

  it('price per kg gets ACK on a Self-Checkout model', async () => {
    const scale = simulated('toledo');
    expect(await scale.sendPricePerKg(9.99)).toBe(true);
    await scale.close();
  });

  it('a weight the model cannot show is refused at setScenario', () => {
    const transport = new SimulatorTransport('digitron-ul');
    expect(() => transport.setScenario({ kg: 1.25 })).toThrow(expect.objectContaining({ code: 'INVALID_CONFIG' }));
  });

  it('SIM: with an unknown model is an invalid port', () => {
    expect(() => ScaleLib.make({ model: 'toledo', port: 'SIM:nope' })).toThrow(expect.objectContaining({ code: 'PORT_INVALID' }));
  });

  it('a session on a real port has no simulator', () => {
    expect(ScaleLib.make({ model: 'toledo', port: 'COM9' }).simulator).toBeNull();
  });
});
