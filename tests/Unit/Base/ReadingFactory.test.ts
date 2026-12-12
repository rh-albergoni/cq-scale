import { describe, expect, it } from 'vitest';
import { toReading } from '../../../src/Protocol/Base/ReadingFactory.js';
import type { Interpretation } from '../../../src/Protocol/Base/ScaleProtocolBase.js';
import { ScaleMessages } from '../../../src/Protocol/ScaleMessages.js';

const RAW = Uint8Array.from([0x02, 0x03]);
const AT = 1_700_000_000_000;
const read = (interpretation: Interpretation, alive = true) => toReading(interpretation, RAW, alive, AT);
const m = ScaleMessages.status;

describe('toReading', () => {
  it.each([
    [{ code: -1, kgText: null }, true, 'unstable', null, m.unstable],
    [{ code: -2, kgText: null }, true, 'negative', null, m.negative],
    [{ code: -9, kgText: null }, false, 'no-response', null, m['no-response']],
    [{ code: -9, kgText: null }, true, 'invalid', null, m.invalid],
    [{ code: -10, kgText: null }, true, 'overload', null, m.overload],
    [{ code: -11, kgText: null }, true, 'not-ready', null, m['not-ready']],
    [{ code: -12, kgText: null }, true, 'not-ready', null, m['not-ready']],
    [{ code: 0, kgText: '0.000' }, true, 'ok', 0, ScaleMessages.emptyPlate],
    [{ code: 1.5, kgText: '1.500' }, true, 'ok', 1.5, m.ok],
    [{ code: -1.25, kgText: '-1.25' }, true, 'negative', -1.25, m.negative],
  ] as const)('code %o (alive %s) → %s', (interpretation, alive, status, kg, message) => {
    const reading = read(interpretation, alive);
    expect(reading).toMatchObject({ status, kg, compatCode: interpretation.code, alive, message, raw: RAW, at: AT });
    expect(reading.kgText).toBe(kg === null ? null : interpretation.kgText);
    expect(reading.compatError).toBeUndefined();
  });

  it('an error the original let escape is invalid, with the class name', () => {
    const reading = read({ code: -9, kgText: null, error: 'EStringListError' });
    expect(reading).toMatchObject({ status: 'invalid', kg: null, kgText: null, compatCode: -9, compatError: 'EStringListError', message: m.invalid });
  });

  it('negative with -1 or -2 kg is a state (the compat code collides)', () => {
    expect(read({ code: -2, kgText: '-2.000' }).kg).toBeNull();
  });
});
