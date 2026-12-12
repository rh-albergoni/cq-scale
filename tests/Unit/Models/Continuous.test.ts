import { describe, expect, it } from 'vitest';
import { createProtocol } from '../../../src/Protocol/Base/ProtocolFactory.js';
import { toReading } from '../../../src/Protocol/Base/ReadingFactory.js';
import type { ProtocolOptions } from '../../../src/Protocol/Base/ScaleProtocolBase.js';
import { ScaleModels, type ScaleModel } from '../../../src/Protocol/ScaleModel.js';
import { bytesToHex, hexToBytes } from '../../Support/compatCase.js';

const text = (s: string) => bytesToHex(Uint8Array.from(s, (c) => c.charCodeAt(0)));

const frameOf = (model: ScaleModel, hex: string) => {
  const split = createProtocol(model).frame(hexToBytes(hex));
  return split === null ? null : { frame: bytesToHex(split.frame), rest: bytesToHex(split.rest) };
};

const read = (model: ScaleModel, s: string, options: ProtocolOptions = {}) => {
  const bytes = hexToBytes(text(s));
  return toReading(createProtocol(model, { profile: 'compat', ...options }).interpret(bytes), bytes, true);
};

const LIDER = text('\x0101.250 E\x02');

// [model, a whole frame, two stuck frames give]
const CASES: [ScaleModel, string, 'first' | 'last'][] = [
  ['lider', LIDER, 'last'],
  ['lenke-lk2500', text('\x020001250XX\r'), 'last'],
  ['precision', text('B001250\r'), 'last'],
  ['afts', text('\x02052.100\x03'), 'first'],
  ['alfa', text('\x02ABC001250\x03'), 'first'],
  ['micheletti', text('\x02AB001.250\x03'), 'first'],
  ['marel-cg62xl', text('\x02XXXXXXXXXXXXX    1.250'), 'last'],
  ['capital', text('E  1.250X\r'), 'first'],
  ['saturno', text('001,250E\r\n'), 'first'],
  ['trentin', text('D000658\r'), 'first'],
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

describe('frame() with its own rule', () => {
  it('Trentin Condec drops the LF the previous CRLF line left', () => {
    const condec = text('\x02 001.250KG \r');
    const split = frameOf('trentin', `${condec} 0A ${condec} 0A`);
    expect(split).toEqual({ frame: condec, rest: `0A ${condec} 0A` });
    expect(frameOf('trentin', split!.rest)).toEqual({ frame: condec, rest: '0A' });
    expect(frameOf('trentin', '0A')).toBeNull();
  });

  it('Weigh TRU-Test hands over what is inside the brackets', () => {
    expect(frameOf('weigh-tru-test', text('xx[U102.5][10'))).toEqual({ frame: text('U102.5'), rest: text('[10') });
    expect(frameOf('weigh-tru-test', text('[10'))).toBeNull();
  });
});

describe('continuous and own-cut interpret()', () => {
  it('Lider: the last stable frame wins over a newer unstable one', () => {
    expect(read('lider', '\x0101.250 E\x02\x0101.000 I\x02')).toMatchObject({ status: 'ok', kg: 1.25 });
    expect(read('lider', '\x0101.000 I\x02')).toMatchObject({ status: 'unstable' });
  });

  it('Lenke and Saturno read the separator of the region', () => {
    expect(read('lenke-lk2500', '\x020001.25XX\r', { compatDecimalSeparator: '.' })).toMatchObject({ kg: 1.25, kgText: '0001.25' });
    expect(read('saturno', '001.250E', { compatDecimalSeparator: '.' })).toMatchObject({ kg: 1.25 });
    expect(read('saturno', '001,250E', { compatDecimalSeparator: '.' })).toMatchObject({ kg: 0 });
  });

  it('Precision with an empty answer is invalid, never throws', () => {
    expect(read('precision', '')).toMatchObject({ status: 'invalid', compatError: 'EAccessViolation' });
  });

  it('Saturno only upper-cases ASCII letters', () => {
    expect(read('saturno', '001,250e\r\n')).toMatchObject({ kg: 1.25, kgText: '001.250' });
  });

  it('Trentin reads M as not ready and is serial only', () => {
    expect(read('trentin', '\x02 MMMMMMMKG\r')).toMatchObject({ status: 'not-ready', compatCode: -11 });
    expect(Object.values(ScaleModels).filter((m) => m.serialOnly).map((m) => m.model)).toEqual(['trentin']);
  });

  it('Weigh TRU-Test reads the frame without brackets, and U is unstable', () => {
    expect(read('weigh-tru-test', '102.5')).toMatchObject({ status: 'ok', kg: 102.5, kgText: '102.5' });
    expect(read('weigh-tru-test', 'U102.5')).toMatchObject({ status: 'unstable' });
    expect(read('weigh-tru-test', '[102.5]')).toMatchObject({ compatCode: 0 });
  });

  it('Marel never divides an integer', () => {
    expect(read('marel-cg62xl', '\x02XXXXXXXXXXXXX000001250')).toMatchObject({ kg: 1250, kgText: '1250' });
  });
});
