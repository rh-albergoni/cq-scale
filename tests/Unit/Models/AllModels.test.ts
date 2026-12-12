import { describe, expect, it } from 'vitest';
import { createProtocol } from '../../../src/Protocol/Base/ProtocolFactory.js';
import { ScaleModel } from '../../../src/Protocol/ScaleModel.js';

const models = Object.values(ScaleModel);

/** Same bytes on every run, so a failure can be repeated. */
function randomBytes(count: number, seed: number): Uint8Array {
  let state = seed;
  return Uint8Array.from({ length: count }, () => {
    state = (state * 1103515245 + 12345) % 0x80000000;
    return state >>> 16;
  });
}

describe('every model of the registry', () => {
  it('has the 40', () => expect(models).toHaveLength(40));

  it.each(models)('%s comes from the factory and handles an empty buffer', (model) => {
    const protocol = createProtocol(model);
    expect(protocol.info.model).toBe(model);
    expect(protocol.frame(new Uint8Array(0))).toBeNull();
    expect(() => protocol.interpret(new Uint8Array(0))).not.toThrow();
  });

  it.each(models.flatMap((model) => (['compat', 'recommended'] as const).map((profile) => [model, profile] as const)))('%s never throws with garbage (%s)', (model, profile) => {
    const protocol = createProtocol(model, { profile });
    for (const [i, count] of [0, 1, 64].entries()) {
      for (let seed = 1; seed <= 20; seed++) {
        const garbage = randomBytes(count, seed * 31 + i);
        expect(() => protocol.frame(garbage), `seed ${seed}`).not.toThrow();
        expect(() => protocol.interpret(garbage), `seed ${seed}`).not.toThrow();
      }
    }
  });
});
