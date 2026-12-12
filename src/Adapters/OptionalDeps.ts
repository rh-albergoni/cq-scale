import { ScaleDependencyException } from '../Exceptions/ScaleDependencyException.js';

export type OptionalDep = 'serialport';

const loaded = new Map<OptionalDep, Promise<unknown>>();

// só o próprio pacote ausente é "falta": dependência dele ausente ou binário quebrado é falha ao carregar
const isMissing = (error: unknown, pkg: string): boolean => {
  const { code, message } = (error ?? {}) as { code?: unknown; message?: unknown };
  const text = String(message);
  const notFound = code === 'ERR_MODULE_NOT_FOUND' || code === 'MODULE_NOT_FOUND' || /Cannot find (package|module)|Could not resolve|Failed to resolve/.test(text);
  // Node cita entre aspas simples, bundlers entre aspas duplas
  return notFound && (text.includes(`'${pkg}'`) || text.includes(`"${pkg}"`));
};

/** Optional peers, loaded with `import()` only when used. Missing = DEPENDENCY_MISSING, broken = DEPENDENCY_LOAD_FAILED. */
export const OptionalDeps = {
  /** `injected` (from `bridge.deps`) wins and skips the import. A namespace with `default` is unwrapped, like the import. */
  async load(pkg: OptionalDep, feature: string, injected?: unknown): Promise<unknown> {
    if (injected !== undefined) return (injected as { default?: unknown } | null)?.default ?? injected;
    let pending = loaded.get(pkg);
    if (!pending) {
      // nome em variável para o bundler não tentar resolver o peer
      const specifier: string = pkg;
      pending = import(specifier).then((mod: { default?: unknown }) => mod.default ?? mod);
      loaded.set(pkg, pending);
      // falha não fica na memória: o app pode instalar e tentar de novo
      pending.catch(() => loaded.delete(pkg));
    }
    try {
      return await pending;
    } catch (error) {
      if (isMissing(error, pkg)) throw new ScaleDependencyException({ pkg, feature }, error);
      const reason = error instanceof Error ? error.message : String(error);
      throw new ScaleDependencyException({ pkg, feature, reason }, error, 'DEPENDENCY_LOAD_FAILED');
    }
  },
};
