import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const ENTRY = join(ROOT, 'src', 'protocol.ts');

const BANNED: Array<[string, RegExp]> = [
  ['node builtin', new RegExp(`['"]${'node'}:`)],
  // uso real do Buffer do Node, não a palavra num texto de log nem ArrayBuffer
  ['Buffer', /\bnew\s+Buffer\b|\bBuffer\s*[.(]|(?:[.:<|,(]|\b(?:as|typeof|extends|instanceof))\s*Buffer\b/],
  ['process', /\bprocess\./],
  ['require', /\brequire\(/],
  ['optional peer', /['"]serialport['"]/],
];

// comentário pode falar desses nomes, só o código conta
const stripComments = (code: string) => code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"])\/\/.*$/gm, '$1');

function resolveImport(from: string, spec: string): string {
  const base = join(dirname(from), spec);
  const candidates = [base.replace(/\.js$/, '.ts'), `${base}.ts`, join(base, 'index.ts')];
  const found = candidates.find(existsSync);
  if (!found) throw new Error(`Cannot resolve ${spec} from ${relative(ROOT, from)}`);
  return found;
}

// qualquer import não relativo (estático ou dinâmico) que a entrada alcança
const external: string[] = [];

function reachable(entry: string): Set<string> {
  const seen = new Set<string>();
  const queue = [entry];
  while (queue.length > 0) {
    const file = queue.pop()!;
    if (seen.has(file)) continue;
    seen.add(file);
    const code = stripComments(readFileSync(file, 'utf8'));
    for (const m of code.matchAll(/(?:\bfrom|\bimport)\s*\(?\s*['"]([^'"]+)['"]/g)) {
      const spec = m[1]!;
      if (spec.startsWith('./') || spec.startsWith('../')) queue.push(resolveImport(file, spec));
      else external.push(`${relative(ROOT, file)}: ${spec}`);
    }
  }
  return seen;
}

describe('Protocol entry', () => {
  const files = [...reachable(ENTRY)];

  it('reaches the support files', () => {
    expect(files.length).toBeGreaterThan(5);
  });

  it('reaches no package import at all, only relative files', () => {
    expect(external).toEqual([]);
  });

  it('the Buffer check catches real use only', () => {
    const re = BANNED.find(([what]) => what === 'Buffer')![1];
    for (const code of ['Buffer.from(x)', 'new Buffer(3)', 'let b: Buffer', 'Array<Buffer>', 'globalThis.Buffer', 'x as Buffer', 'typeof Buffer', 'Buffer(3)']) {
      expect(re.test(code), code).toBe(true);
    }
    for (const code of ['log(`Esvaziando Buffer: 3 linhas`)', 'new ArrayBuffer(8)', 'x: ArrayBuffer', 'const buffer: string[] = []']) {
      expect(re.test(code), code).toBe(false);
    }
  });

  it('reaches only platform-free code', () => {
    const problems = files.flatMap((file) => {
      const code = stripComments(readFileSync(file, 'utf8'));
      return BANNED.filter(([, re]) => re.test(code)).map(([what]) => `${relative(ROOT, file)}: ${what}`);
    });
    expect(problems).toEqual([]);
  });
});
