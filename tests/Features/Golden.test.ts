import { describe, expect, it } from 'vitest';
import { createProtocol } from '../../src/Protocol/Base/ProtocolFactory.js';
import { toReading } from '../../src/Protocol/Base/ReadingFactory.js';
import { bytesToHex, listCaseNames, loadCompatCase } from '../Support/compatCase.js';

const names = listCaseNames();

describe('Golden (compat profile)', () => {
  it('has the 55 cases', () => {
    expect(names).toHaveLength(55);
  });

  for (const name of names) {
    it(name, () => {
      const c = loadCompatCase(name);
      const protocol = createProtocol(c.model, { position: c.position, profile: 'compat' });

      expect(protocol.info.compatLabel, 'label').toBe(c.expected.label);

      const written = [...(c.sendsRequest ? protocol.request() : []), ...(c.pricePerKg === undefined ? [] : protocol.pricePerKgRequest(c.pricePerKg))];
      expect(bytesToHex(Uint8Array.from(written)), 'request bytes').toBe(bytesToHex(c.requestBytes));

      expect(c.responses).toHaveLength(c.expected.responses.length);
      c.responses.forEach((response, i) => {
        const expected = c.expected.responses[i]!;
        const reading = toReading(protocol.interpret(response), response, response.length > 0);
        const where = `${name} #${i} [${bytesToHex(response)}]`;
        expect(bytesToHex(response), where).toBe(expected.hex);
        if (expected.error !== undefined) {
          expect(reading.compatError, where).toBe(expected.error);
        } else {
          expect(reading.compatError, where).toBeUndefined();
          expect(reading.compatCode, where).toBe(expected.weight);
        }
      });
    });
  }
});
