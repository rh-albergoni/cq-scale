import { ScaleCancelledException } from '../Exceptions/ScaleCancelledException.js';

const KEY = Symbol.for('cq-scale.port-queues');

// no globalThis para que as duas entradas (ESM e CJS) e cópias duplicadas do pacote dividam a mesma fila
const store = globalThis as typeof globalThis & { [KEY]?: Map<string, Promise<void>> };
const queues = (store[KEY] ??= new Map<string, Promise<void>>());

/** One job at a time per port id, different ports in parallel. A failed job does not block the next. */
export const PortQueue = {
  /** Runs `task` after every job queued before it on `id`. Aborting while waiting rejects with `CANCELLED` and skips the task. */
  run<T>(id: string, task: () => Promise<T>, signal?: AbortSignal): Promise<T> {
    const previous = queues.get(id) ?? Promise.resolve();
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    const tail = previous.then(() => gate);
    queues.set(id, tail);
    void tail.then(() => {
      if (queues.get(id) === tail) queues.delete(id);
    });

    return new Promise<T>((resolve, reject) => {
      const onAbort = () => {
        release();
        reject(new ScaleCancelledException({}, signal?.reason));
      };
      if (signal?.aborted) return onAbort();
      signal?.addEventListener('abort', onAbort, { once: true });
      void previous.then(async () => {
        if (signal?.aborted) return;
        signal?.removeEventListener('abort', onAbort);
        try {
          resolve(await task());
        } catch (error) {
          reject(error);
        } finally {
          release();
        }
      });
    });
  },
};
