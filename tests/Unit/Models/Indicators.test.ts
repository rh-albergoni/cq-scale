import { describe, expect, it } from 'vitest';
import { lines, LF } from '../../../src/Protocol/Base/FrameReaders.js';
import { createProtocol } from '../../../src/Protocol/Base/ProtocolFactory.js';
import type { ProtocolOptions } from '../../../src/Protocol/Base/ScaleProtocolBase.js';
import { toReading } from '../../../src/Protocol/Base/ReadingFactory.js';
import { ScaleModels, type ScaleModel } from '../../../src/Protocol/ScaleModel.js';
import { bytesToHex, hexToBytes } from '../../Support/compatCase.js';

const text = (s: string) => bytesToHex(Uint8Array.from(s, (c) => c.charCodeAt(0)));

const frameOf = (model: ScaleModel, hex: string) => {
  const split = createProtocol(model, { profile: 'compat' }).frame(hexToBytes(hex));
  return split === null ? null : { frame: bytesToHex(split.frame), rest: bytesToHex(split.rest) };
};

const read = (model: ScaleModel, s: string, options: ProtocolOptions = {}) => {
  const bytes = hexToBytes(text(s));
  return toReading(createProtocol(model, { profile: 'compat', ...options }).interpret(bytes), bytes, true);
};

const ST_US_OL = text('ST,GS,+   0.298  kg\r\n');
const WT3000_ABS = text('ST,NT,+  0.876kg\r\n');
const WT1000 = text('0,001.250,000.000,001.250\r\n');
const WT27R = text('EB,kg,B: 001500,T:000000,L: 001500\r\n');
const LUCASTEC = text('\x020000 000001 20/06/05 50.00 kg B  0.60 kg T  49.40 kg L\r');
const SICILIANO_IP09 = '02 53 49 43 20 30 31 2E 32 35 30 6B 67 42 03 00 0A';
const SICILIANO_IP10 = '02 42 52 20 30 35 2E 30 30 30 6B 67 54 52 20 30 31 2E 30 30 30 6B 67 03 00 0A';
const MAGNA = text('\tL 1.250kg\r');

// [model, a whole frame, two stuck frames give]
const CASES: [ScaleModel, string, 'first' | 'last'][] = [
  ['libratek', ST_US_OL, 'last'],
  ['libratek-wt3000ir', ST_US_OL, 'first'],
  ['weightech-wt3000ir-abs', ST_US_OL, 'last'],
  ['weightech-wt3000-abs', `${WT3000_ABS} ${WT3000_ABS}`, 'first'],
  ['weightech-wt1000', `${WT1000} ${WT1000}`, 'first'],
  ['weightech-wt27r-eth', WT27R, 'first'],
  ['lucastec', LUCASTEC, 'first'],
  ['siciliano', SICILIANO_IP09, 'first'],
  ['siciliano', SICILIANO_IP10, 'first'],
  ['magna', MAGNA, 'first'],
];

describe.each(CASES)('%s frame() of %s', (model, whole, stuck) => {
  it('whole frame', () => expect(frameOf(model, whole)).toEqual({ frame: whole, rest: '' }));

  it('half a frame waits for more', () => {
    expect(frameOf(model, whole.slice(0, -3))).toBeNull();
    expect(frameOf(model, '')).toBeNull();
  });

  it('two stuck frames', () => {
    expect(frameOf(model, `${whole} ${whole}`)).toEqual(stuck === 'last' ? { frame: whole, rest: '' } : { frame: whole, rest: whole });
  });
});

describe('frame() of the answers without a documented end', () => {
  it.each<ScaleModel>(['urano', 'urano-udc', 'urano-pop'])('%s takes everything that arrived', (model) => {
    const all = text('\x1bB * PESO: 5,10kg\x1bE');
    expect(frameOf(model, all)).toEqual({ frame: all, rest: '' });
  });

  it('Siciliano drops the garbage before the STX', () => {
    expect(frameOf('siciliano', `30 30 ${SICILIANO_IP09}`)).toEqual({ frame: SICILIANO_IP09, rest: '' });
  });
});

describe('lines()', () => {
  it('waits for every line', () => {
    const two = lines(2, LF);
    expect(two(hexToBytes('30 0A 31'))).toBeNull();
    expect(two(hexToBytes('30 0A 31 0A 32'))?.rest).toEqual(hexToBytes('32'));
  });
});

describe('indicators interpret()', () => {
  it('Libratek reads 0 without a position and the weight with one', () => {
    const frame = 'ST,GS,+0000.298kg\r\n';
    expect(read('libratek', frame)).toMatchObject({ status: 'ok', compatCode: 0 });
    expect(read('libratek', frame, { position: { start: 7, length: 9 } })).toMatchObject({ status: 'ok', kg: 0.298, kgText: '+0000.298' });
  });

  it('Libratek WT3000IR bad number is invalid with the compat error, never throws', () => {
    expect(read('libratek-wt3000ir', 'ST,GS,+   x.xxx  kg')).toMatchObject({ status: 'invalid', compatError: 'EConvertError' });
    expect(read('libratek-wt3000ir', 'ST,GS,+   0.298  kg')).toMatchObject({ kgText: '0.298' });
  });

  it('WT1000 keeps the sign of the net weight', () => {
    expect(read('weightech-wt1000', '0,001.250,000.000,-01.250\r\n0,001.250,000.000,-01.250\r\n')).toMatchObject({
      status: 'negative',
      kgText: '-01.250',
    });
  });

  it('Urano reads a real negative after a space', () => {
    expect(read('urano', '\x1bB * PESO: -5,10kg\x1bE')).toMatchObject({ status: 'negative', kg: -5.1, kgText: '-5.10' });
  });

  it('Urano POP waits 600 ms after the request, the others use the session default', () => {
    expect(ScaleModels['urano-pop'].waitAfterRequestMs).toBe(600);
    expect(ScaleModels.urano.waitAfterRequestMs).toBe(0);
  });

  it('LucasTec with a label missing is invalid', () => {
    expect(read('lucastec', '\x020000 50.00 kg B  0.60 kg T')).toMatchObject({ status: 'invalid', compatError: 'EConvertError' });
  });

  it('Siciliano IP10 depends on the decimal separator', () => {
    const ip10 = '\x02BR 05.000kgTR 01.000kg\x03\x00\n';
    expect(read('siciliano', ip10)).toMatchObject({ status: 'invalid', compatError: 'EConvertError' });
    expect(read('siciliano', ip10, { compatDecimalSeparator: '.' })).toMatchObject({ status: 'ok', kg: 5 });
  });
});
