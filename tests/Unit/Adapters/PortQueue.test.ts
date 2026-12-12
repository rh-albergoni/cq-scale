import { describe, expect, it } from 'vitest';
import { PortQueue } from '../../../src/Adapters/PortQueue.js';

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe('PortQueue', () => {
  it('runs jobs on the same port one at a time, in order', async () => {
    const log: string[] = [];
    const job = (name: string, ms: number) => async () => {
      log.push(`${name}:start`);
      await wait(ms);
      log.push(`${name}:end`);
      return name;
    };
    const results = await Promise.all([PortQueue.run('q-same', job('a', 20)), PortQueue.run('q-same', job('b', 1))]);
    expect(results).toEqual(['a', 'b']);
    expect(log).toEqual(['a:start', 'a:end', 'b:start', 'b:end']);
  });

  it('runs different ports in parallel', async () => {
    const log: string[] = [];
    const job = (name: string) => async () => {
      log.push(`${name}:start`);
      await wait(10);
      log.push(`${name}:end`);
    };
    await Promise.all([PortQueue.run('q-a', job('a')), PortQueue.run('q-b', job('b'))]);
    expect(log.slice(0, 2).sort()).toEqual(['a:start', 'b:start']);
  });

  it('a failed job does not block the next', async () => {
    const failing = PortQueue.run('q-fail', async () => {
      throw new Error('boom');
    });
    const next = PortQueue.run('q-fail', async () => 'next');
    await expect(failing).rejects.toThrow('boom');
    await expect(next).resolves.toBe('next');
  });

  it('aborting while waiting rejects with CANCELLED, skips the job and frees the queue', async () => {
    const controller = new AbortController();
    let ran = false;
    const first = PortQueue.run('q-abort', () => wait(20));
    const second = PortQueue.run('q-abort', async () => (ran = true), controller.signal);
    controller.abort();
    await expect(second).rejects.toMatchObject({ code: 'CANCELLED' });
    await first;
    await expect(PortQueue.run('q-abort', async () => 'after')).resolves.toBe('after');
    expect(ran).toBe(false);
  });

  it('keeps the queues on globalThis, shared by every copy of the package', () => {
    expect((globalThis as Record<symbol, unknown>)[Symbol.for('cq-scale.port-queues')]).toBeInstanceOf(Map);
  });
});
