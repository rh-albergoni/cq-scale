import { afterEach, describe, expect, it } from 'vitest';
import { ScaleLib } from '../../../src/Facade/ScaleLib.js';
import { FakeTcpScale, type FakeTcpMode } from '../../Support/FakeTcpScale.js';
import { bytesToHex, hexToBytes } from '../../Support/compatCase.js';

const FRAME = hexToBytes('02 30 31 35 30 30 03');
let fake: FakeTcpScale | null = null;

async function tcpScale(mode: FakeTcpMode, readMs = 200) {
  fake = new FakeTcpScale(mode);
  const port = await fake.start();
  return ScaleLib.make({ model: 'toledo', port: `TCP:127.0.0.1:${port}`, timeouts: { readMs, connectMs: 500 } });
}

afterEach(async () => {
  await fake?.stop();
  fake = null;
});

describe('TCP transport', () => {
  it('asks and reads the answer, keeping the connection', async () => {
    const scale = await tcpScale({ kind: 'answer', bytes: FRAME });
    expect(await scale.read()).toMatchObject({ status: 'ok', compatCode: 1.5 });
    expect(await scale.read()).toMatchObject({ status: 'ok', compatCode: 1.5 });
    expect(fake!.received.map(bytesToHex)).toEqual(['05', '05']);
    expect(fake!.connections).toBe(1);
    expect(scale.status()).toMatchObject({ open: true, alive: true });
    await scale.close();
    expect(scale.status().open).toBe(false);
  });

  it('mute scale = no-response', async () => {
    const scale = await tcpScale({ kind: 'mute' });
    expect(await scale.read()).toMatchObject({ status: 'no-response', alive: false });
    await scale.close();
  });

  it('closes in the middle: the half frame is read, the port shows closed and the next reading reconnects', async () => {
    const scale = await tcpScale({ kind: 'close-mid', bytes: hexToBytes('02 30 31') });
    const reading = await scale.read();
    expect(reading.alive).toBe(true);
    expect(bytesToHex(reading.raw)).toBe('02 30 31');
    expect(scale.status().open).toBe(false);
    fake!.mode = { kind: 'answer', bytes: FRAME };
    expect((await scale.read()).compatCode).toBe(1.5);
    expect(fake!.connections).toBe(2);
    await scale.close();
  });

  it('joins a frame sent in chunks', async () => {
    const scale = await tcpScale({ kind: 'chunks', chunks: [hexToBytes('02 30'), hexToBytes('31 35'), hexToBytes('30 30 03')], gapMs: 15 });
    expect((await scale.read()).compatCode).toBe(1.5);
    await scale.close();
  });

  it('nobody listening = PORT_NOT_FOUND', async () => {
    fake = new FakeTcpScale({ kind: 'mute' });
    const port = await fake.start();
    await fake.stop();
    fake = null;
    const scale = ScaleLib.make({ model: 'toledo', port: `TCP:127.0.0.1:${port}`, timeouts: { connectMs: 500 } });
    const error = await scale.open().catch((e: { code: string }) => e);
    if (error === undefined) {
      // WSL espelhado aceita a conexão e derruba logo depois: aí a queda aparece no status
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(scale.status().open).toBe(false);
    } else {
      expect(error).toMatchObject({ code: 'PORT_NOT_FOUND' });
    }
  });
});
