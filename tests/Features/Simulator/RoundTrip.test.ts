import { describe, expect, it } from 'vitest';
import { createProtocol } from '../../../src/Protocol/Base/ProtocolFactory.js';
import { toReading } from '../../../src/Protocol/Base/ReadingFactory.js';
import { listModels, type ScaleModel } from '../../../src/Protocol/ScaleModel.js';
import { ScaleResponder } from '../../../src/Protocol/Simulator/ScaleResponder.js';
import { POSITION } from '../../Support/simulatorConfig.js';

const VALUES = [0, 0.005, 1.25, 12.34, 99.999, 250.5, 4321.5];

const THREE_DECIMALS = [0.005, 99.999];
const ONE_DECIMAL = [0.005, 1.25, 12.34, 99.999];
const FIVE_DIGITS = [250.5, 4321.5];
const SIX_DIGITS = [4321.5];

/** Values each model cannot show, with the reason. Any value out of this list must come back the same. */
const CANNOT: Partial<Record<ScaleModel, { values: number[]; reason: string }>> = {
  none: { values: FIVE_DIGITS, reason: '5 dígitos com 3 casas (até 99,999)' },
  generic: { values: FIVE_DIGITS, reason: '5 dígitos com 3 casas (até 99,999)' },
  marte: { values: FIVE_DIGITS, reason: '5 dígitos com 3 casas (até 99,999)' },
  filizola: { values: FIVE_DIGITS, reason: '5 dígitos com 3 casas (até 99,999)' },
  toledo: { values: FIVE_DIGITS, reason: '5 dígitos com 3 casas (até 99,999)' },
  magellan: { values: FIVE_DIGITS, reason: '5 dígitos com 3 casas (até 99,999)' },
  'toledo-2180': { values: FIVE_DIGITS, reason: '`PP.PPP` (até 99,999)' },
  'toledo-ti420': { values: FIVE_DIGITS, reason: '`PP.PPP` (até 99,999)' },
  lider: { values: FIVE_DIGITS, reason: '`PP.PPP` (até 99,999)' },
  rinnert: { values: FIVE_DIGITS, reason: '`+PP.PPP` (até 99,999)' },
  muller: { values: FIVE_DIGITS, reason: '`+PP.PPP` (até 99,999)' },
  siciliano: { values: FIVE_DIGITS, reason: 'IP09 `PP.PPP` (até 99,999)' },
  'urano-pop': { values: FIVE_DIGITS, reason: 'campo de 7 caracteres com 3 casas (até 99,999)' },
  digitron: { values: [...THREE_DECIMALS, 4321.5], reason: '5 dígitos com 2 casas (até 999,99)' },
  urano: { values: THREE_DECIMALS, reason: '2 casas' },
  'urano-udc': { values: THREE_DECIMALS, reason: '2 casas' },
  lucastec: { values: THREE_DECIMALS, reason: '2 casas' },
  alfa: { values: THREE_DECIMALS, reason: '6 dígitos com 2 casas' },
  'weightech-wt3000ir-abs': { values: THREE_DECIMALS, reason: '2 casas (`300.00`)' },
  'digitron-ul': { values: ONE_DECIMAL, reason: '1 casa (`E1234.5`)' },
  'weigh-tru-test': { values: ONE_DECIMAL, reason: '1 casa (`[102.5]`)' },
  'toledo-2090n': { values: SIX_DIGITS, reason: '6 dígitos com 3 casas (até 999,999)' },
  saturno: { values: SIX_DIGITS, reason: '`PPP,PPP` (até 999,999)' },
  afts: { values: SIX_DIGITS, reason: '`PPP.PPP` (até 999,999)' },
  micheletti: { values: SIX_DIGITS, reason: '`PPP.PPP` (até 999,999)' },
  'toledo-9091': { values: SIX_DIGITS, reason: '6 dígitos' },
  'weightech-wt1000': { values: SIX_DIGITS, reason: '`PPP.PPP` (até 999,999)' },
  'weightech-wt3000-abs': { values: SIX_DIGITS, reason: '7 caracteres com o ponto (até 999,999)' },
  'toledo-bcs21': { values: SIX_DIGITS, reason: '`PPP.PPP` (até 999,999)' },
  precision: { values: SIX_DIGITS, reason: '6 dígitos com 3 casas (até 999,999)' },
  'weightech-wt27r-eth': { values: SIX_DIGITS, reason: '6 dígitos em gramas (até 999,999)' },
  capital: { values: SIX_DIGITS, reason: '7 caracteres com o ponto (até 999,999)' },
  trentin: { values: SIX_DIGITS, reason: '`PPP.PPP` (até 999,999)' },
  magna: { values: SIX_DIGITS, reason: 'formato inferido, campo de 6 dígitos com 3 casas (até 999,999)' },
  ramuza: { values: SIX_DIGITS, reason: '`+PPP,PPP` (até 999,999)' },
};

/** Like the session: `frame()` for each line the model reads, the last one is interpreted. */
function interpretAnswer(model: ScaleModel, bytes: Uint8Array) {
  const protocol = createProtocol(model, { position: POSITION[model] });
  const lines = Number(/^lines:(\d+)$/.exec(protocol.info.reads)?.[1] ?? 1);
  let buffer = bytes;
  let frame = bytes;
  for (let line = 0; line < lines; line++) {
    const split = protocol.frame(buffer);
    if (split === null) break;
    frame = split.frame;
    buffer = split.rest;
  }
  return toReading(protocol.interpret(frame), frame, true, 0);
}

describe('Simulator round trip', () => {
  const cases = listModels().flatMap(({ model }) => VALUES.map((kg) => [model, kg] as const));

  it.each(cases)('%s %s kg', (model, kg) => {
    const responder = ScaleResponder.for(model);
    if (CANNOT[model]?.values.includes(kg)) {
      expect(() => responder.respond({ kg })).toThrow(expect.objectContaining({ code: 'INVALID_CONFIG' }));
      return;
    }
    const reading = interpretAnswer(model, responder.respond({ kg }));
    expect(reading).toMatchObject({ status: 'ok', kg });
  });

  it('every listed model exists and has a reason', () => {
    for (const [model, entry] of Object.entries(CANNOT)) {
      expect(listModels().some((info) => info.model === model)).toBe(true);
      expect(entry.reason).not.toBe('');
    }
  });

  it('a weight is never rounded to fit', () => {
    expect(() => ScaleResponder.for('toledo').respond({ kg: 1.2345 })).toThrow(/não mostra 1,2345 kg/);
  });

  it('a negative or broken weight is refused', () => {
    for (const kg of [-1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => ScaleResponder.for('toledo').respond({ kg })).toThrow(expect.objectContaining({ code: 'INVALID_CONFIG' }));
    }
  });

  it('an unknown model is a config error', () => {
    expect(() => ScaleResponder.for('nope' as ScaleModel)).toThrow(expect.objectContaining({ code: 'INVALID_CONFIG' }));
  });
});
