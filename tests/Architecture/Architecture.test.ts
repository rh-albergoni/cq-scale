import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { ScaleErrorCode } from '../../src/Protocol/ScaleErrorCode.js';
import { ScaleMessages } from '../../src/Protocol/ScaleMessages.js';
import { WeightStatus } from '../../src/Protocol/WeightStatus.js';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const FIXTURES = join(ROOT, 'tests', 'Fixtures');

// montada em pedaços para este arquivo não acusar a si mesmo
const FORBIDDEN = new RegExp(['ac', 'br'].join(''), 'i');
const ELECTRON = new RegExp(`(?:\\bfrom\\s+|\\bimport\\s*\\(?\\s*|\\brequire\\s*\\(\\s*)['"]${'elec'}tron(?:/[^'"]*)?['"]`);
const ENV = new RegExp(['process', 'env'].join('\\.'));
const NODE_IMPORT = new RegExp(`['"]${'node'}:`);

function walk(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    // release/ é saída do electron-builder (no .gitignore): binário do Chromium pode conter qualquer sequência
    if (full === FIXTURES || name === 'node_modules' || name === 'release') return [];
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

const rel = (file: string) => relative(ROOT, file).split(sep).join('/');
const scanned = [...['src', 'tests', 'scripts', 'tools', 'docs'].flatMap((d) => walk(join(ROOT, d))), join(ROOT, 'README.md')];
const srcFiles = scanned.filter((f) => rel(f).startsWith('src/'));
const read = (file: string) => readFileSync(file, 'utf8');
const offenders = (files: string[], pattern: RegExp) => files.filter((f) => pattern.test(read(f))).map(rel);
const allMessages = [...Object.values(ScaleMessages.status), ScaleMessages.emptyPlate, ...Object.values(ScaleMessages.errors)];

describe('Architecture', () => {
  it('scans something', () => {
    expect(srcFiles.length).toBeGreaterThan(0);
    expect(scanned.map(rel)).toEqual(expect.arrayContaining(['README.md', 'docs/site/index.html']));
  });

  it('never mentions the origin component in content or file names', () => {
    const bad = scanned.filter((f) => FORBIDDEN.test(rel(f)) || FORBIDDEN.test(read(f))).map(rel);
    expect(bad).toEqual([]);
  });

  it('src never imports electron nor reads env vars', () => {
    expect(offenders(srcFiles, ELECTRON)).toEqual([]);
    expect(offenders(srcFiles, ENV)).toEqual([]);
  });

  it('the electron check catches every import form', () => {
    const name = ['elec', 'tron'].join('');
    for (const code of [`import x from '${name}'`, `import '${name}'`, `await import('${name}')`, `require('${name}/main')`]) {
      expect(ELECTRON.test(code), code).toBe(true);
    }
    expect(ELECTRON.test(`import x from '${name}-log'`)).toBe(false);
  });

  it('src/Protocol never imports node builtins', () => {
    expect(offenders(srcFiles.filter((f) => rel(f).startsWith('src/Protocol/')), NODE_IMPORT)).toEqual([]);
  });

  it('every error code and every status has a message', () => {
    expect(Object.keys(ScaleMessages.errors).sort()).toEqual(Object.values(ScaleErrorCode).sort());
    expect(Object.keys(ScaleMessages.status).sort()).toEqual(Object.values(WeightStatus).sort());
  });

  it('no message has a semicolon', () => {
    expect(allMessages.filter((m) => m.includes(';'))).toEqual([]);
  });
});
