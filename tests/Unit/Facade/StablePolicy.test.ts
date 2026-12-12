import { describe, expect, it } from 'vitest';
import { StablePolicy } from '../../../src/Facade/StablePolicy.js';
import type { WeightReading } from '../../../src/Protocol/WeightReading.js';
import type { WeightStatus } from '../../../src/Protocol/WeightStatus.js';

const reading = (status: WeightStatus, kgText: string | null = null): WeightReading => ({
  status,
  kg: kgText === null ? null : Number(kgText),
  kgText,
  compatCode: 0,
  raw: new Uint8Array(0),
  alive: status !== 'no-response',
  message: '',
  at: 0,
});

/** Feeds the readings and returns the index where the policy stopped, or -1. */
const stopsAt = (samples: number, readings: WeightReading[]) => {
  const policy = new StablePolicy(samples);
  return readings.findIndex((r) => policy.shouldStop(r));
};

describe('StablePolicy', () => {
  it('stops at N equal ok readings in a row', () => {
    expect(stopsAt(2, [reading('ok', '1.500'), reading('ok', '1.500')])).toBe(1);
    expect(stopsAt(3, [reading('ok', '1.500'), reading('ok', '1.505'), reading('ok', '1.505'), reading('ok', '1.505')])).toBe(3);
  });

  it('samples 1 = the first stable ok', () => {
    expect(stopsAt(1, [reading('unstable'), reading('ok', '2.000')])).toBe(1);
  });

  it('compares the text as it came, not the number', () => {
    expect(stopsAt(2, [reading('ok', '1.50'), reading('ok', '1.500')])).toBe(-1);
  });

  it('negative and overload stop at once', () => {
    expect(stopsAt(5, [reading('negative')])).toBe(0);
    expect(stopsAt(5, [reading('ok', '1.000'), reading('overload')])).toBe(1);
  });

  it('two no-response in a row stop, one alone does not', () => {
    expect(stopsAt(2, [reading('no-response'), reading('no-response')])).toBe(1);
    expect(stopsAt(2, [reading('no-response'), reading('unstable'), reading('no-response')])).toBe(-1);
  });

  it('unstable, not-ready, invalid and ok with 0 go on and break the streak', () => {
    for (const breaker of [reading('unstable'), reading('not-ready'), reading('invalid'), reading('ok', '0.000')]) {
      expect(stopsAt(2, [reading('ok', '1.500'), breaker, reading('ok', '1.500')])).toBe(-1);
    }
    expect(stopsAt(1, [reading('ok', '0.000'), reading('ok', '0.000')])).toBe(-1);
  });

  it('a no-response breaks the equal streak', () => {
    expect(stopsAt(2, [reading('ok', '1.500'), reading('no-response'), reading('ok', '1.500')])).toBe(-1);
  });
});
