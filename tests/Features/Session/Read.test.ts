import { SerialPortMock } from 'serialport';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryTransport, type MemoryAnswer } from '../../../src/Adapters/Memory/MemoryTransport.js';
import type { ScaleBridge } from '../../../src/Facade/BridgeValidator.js';
import { ScaleLib } from '../../../src/Facade/ScaleLib.js';
import { bytesToHex, hexToBytes, loadCompatCase } from '../../Support/compatCase.js';

// o binding do próprio serialport: importar o pacote do mock direto daria outra cópia (ESM e CJS)
const MockBinding = SerialPortMock.binding;

const READ_MS = 150;
const timeouts = { readMs: READ_MS };
const memory = (model: ScaleBridge['model'], answers: MemoryAnswer[], extra: Partial<ScaleBridge> = {}) => {
  const transport = new MemoryTransport(answers);
  return { transport, scale: ScaleLib.make({ model, transport, timeouts, ...extra }) };
};

/** Mock serial port that answers each write with the next scripted answer. */
function mockSerial(path: string, answers: Uint8Array[]) {
  MockBinding.createPort(path, { echo: false });
  class ScriptedPort extends SerialPortMock {
    override write(data: never): boolean {
      const written = super.write(data);
      const answer = answers.shift();
      if (answer !== undefined) setTimeout(() => this.port?.emitData(Buffer.from(answer)), 1);
      return written;
    }
  }
  return ScaleLib.make({ model: 'toledo', port: path, timeouts, deps: { serialport: { SerialPort: ScriptedPort } } });
}

afterEach(() => MockBinding.reset());

describe('Session read', () => {
  const golden04 = loadCompatCase('04-toledo-prt-b');

  it('memory: golden 04 answer by answer gives the golden code', async () => {
    const { scale, transport } = memory('toledo', golden04.responses);
    for (const expected of golden04.expected.responses) {
      const reading = await scale.read();
      expect(reading.compatCode, expected.hex).toBe(expected.weight);
      expect(bytesToHex(reading.raw)).toBe(expected.hex);
      expect(reading.alive).toBe(true);
    }
    expect(transport.written.map(bytesToHex)).toEqual(golden04.expected.responses.map(() => '05'));
  });

  it('mock serial: golden 04 answer by answer gives the golden code', async () => {
    const scale = mockSerial('COM91', [...golden04.responses]);
    for (const expected of golden04.expected.responses) {
      expect((await scale.read()).compatCode, expected.hex).toBe(expected.weight);
    }
    await scale.close();
  });

  it('a frame in 3 chunks is joined', async () => {
    const { scale } = memory('toledo', [[hexToBytes('02 30 31'), hexToBytes('35 30'), hexToBytes('30 03')]]);
    expect(await scale.read()).toMatchObject({ status: 'ok', kg: 1.5, kgText: '1.500' });
  });

  it('two frames stuck together: golden 06 codes', async () => {
    const c = loadCompatCase('06-toledo-grudado');
    const { scale } = memory('toledo', c.responses);
    for (const expected of c.expected.responses) expect((await scale.read()).compatCode).toBe(expected.weight);
  });

  it('silence is no-response, not alive, not an error', async () => {
    const { scale } = memory('toledo', [null]);
    expect(await scale.read()).toMatchObject({ status: 'no-response', alive: false, compatCode: -9, kg: null });
    expect(scale.status().alive).toBe(false);
  });

  it('garbage goes to the parser when the time runs out (compat): golden 11 codes, alive', async () => {
    const c = loadCompatCase('11-toledo-lixo');
    const { scale } = memory('toledo', c.responses.slice(0, 2), { profile: 'compat' });
    for (const expected of c.expected.responses.slice(0, 2)) {
      const reading = await scale.read();
      expect(reading.compatCode).toBe(expected.weight);
      expect(reading.alive).toBe(true);
      expect(bytesToHex(reading.raw)).toBe(expected.hex);
    }
  });

  it('a model without a known frame end waits for a pause, not the first chunk', async () => {
    // Urano: o quadro chega em dois pedaços, o primeiro sozinho daria outro número
    const { scale } = memory('urano', [[hexToBytes('20 20 31'), hexToBytes('2E 35 30 30')]]);
    const reading = await scale.read();
    expect(bytesToHex(reading.raw)).toBe('20 20 31 2E 35 30 30');
  });

  it('Urano POP waits 600 ms after the request before taking the answer', async () => {
    const { scale } = memory('urano-pop', [hexToBytes('41')]);
    const started = Date.now();
    await scale.read();
    expect(Date.now() - started).toBeGreaterThanOrEqual(590);
  });

  it('lines:5 reads 5 lines and gives the last when the last 3 match', async () => {
    const line = (w: string) => hexToBytes(`60 ${Buffer.from(w).toString('hex').replace(/(..)/g, '$1 ')} 0D`);
    const { scale } = memory('toledo-2180', [[line('01.000'), line('01.200'), line('01.500'), line('01.500'), line('01.500')]]);
    expect(await scale.read()).toMatchObject({ status: 'ok', compatCode: 1.5 });
  });

  it('lines:5 with the last 3 different is unstable, with fewer lines it is invalid', async () => {
    const line = (w: string) => hexToBytes(`60 ${Buffer.from(w).toString('hex').replace(/(..)/g, '$1 ')} 0D`);
    const { scale } = memory('toledo-2180', [
      [line('01.000'), line('01.200'), line('01.500'), line('01.600'), line('01.500')],
      [line('01.000'), line('01.200')],
    ]);
    expect((await scale.read()).status).toBe('unstable');
    expect(await scale.read()).toMatchObject({ status: 'invalid', alive: true, compatCode: -9 });
  });

  it('continuous: sends nothing and takes the next complete frame', async () => {
    const { scale, transport } = memory('lider', []);
    await scale.open();
    const pending = scale.read();
    setTimeout(() => transport.push(hexToBytes('01 30 31 2E 32 35 30 20 45 02')), 5);
    expect(await pending).toMatchObject({ status: 'ok', compatCode: 1.25 });
    expect(transport.written).toEqual([]);
  });

  it('divisor and minKg are applied, the code stays as the golden', async () => {
    const { scale } = memory('toledo', [hexToBytes('02 30 31 35 30 30 03')], { divisor: 1000, minKg: 0.01 });
    expect(await scale.read()).toMatchObject({ compatCode: 1.5, kg: 0.0015, kgText: '0.001500', belowMin: true });
  });

  it('make() never opens the port', async () => {
    const transport = new MemoryTransport();
    const open = vi.spyOn(transport, 'open');
    const scale = ScaleLib.make({ model: 'toledo', transport });
    expect(open).not.toHaveBeenCalled();
    expect(scale.status()).toMatchObject({ open: false, alive: false, lastReadingAt: null, model: 'toledo', port: 'MEMORY' });
  });

  it('open() is idempotent', async () => {
    const { scale, transport } = memory('toledo', []);
    await Promise.all([scale.open(), scale.open()]);
    await scale.open();
    expect(transport.openCount).toBe(1);
  });

  it('logs read.start with the request hex and read.done with status and hex, and a throwing logger does not break the reading', async () => {
    const calls: unknown[] = [];
    const logger = (level: string, msg: string, data?: unknown) => {
      calls.push([level, msg, data]);
      throw new Error('logger broke');
    };
    const { scale } = memory('toledo', [hexToBytes('02 30 31 35 30 30 03')], { logger });
    expect((await scale.read()).status).toBe('ok');
    expect(calls).toContainEqual(['info', 'read.done', { status: 'ok', hex: '02 30 31 35 30 30 03' }]);
    expect(calls).toContainEqual(['debug', 'read.start', expect.objectContaining({ hex: '05' })]);
    expect(calls.map((c) => (c as unknown[])[1])).toEqual(['read.start', 'read.done']);
  });

  it('SIM:toledo reads the simulated scale', async () => {
    const scale = ScaleLib.make({ model: 'toledo', port: 'SIM:toledo', timeouts });
    expect(scale.status().port).toBe('SIM:toledo');
    expect(await scale.read()).toMatchObject({ status: 'ok', kg: 1 });
    await scale.close();
  });

  it('models() lists the 40 models', () => {
    expect(ScaleLib.models()).toHaveLength(40);
  });
});
