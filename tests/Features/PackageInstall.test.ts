import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

// Usa o dist/ que está em disco: rode `npm run dist` antes se mexeu no src/.
const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const npm = (args: string[], cwd: string) => execFileSync('npm', args, { cwd, encoding: 'utf8', stdio: 'pipe' });

let dir = '';
let app = '';
const run = (file: string, code: string) => {
  writeFileSync(join(app, file), code);
  return execFileSync(process.execPath, [file], { cwd: app, encoding: 'utf8' }).trim();
};

// golden 04, 1ª resposta: Toledo com 1,5 kg
const PROTOCOL = `const r = m.createProtocol('toledo', { profile: 'compat' }).interpret(Uint8Array.from([0x02, 0x30, 0x31, 0x35, 0x30, 0x30, 0x03])); console.log(r.code);`;
const SIMULATOR = `const s = m.ScaleLib.make({ model: 'toledo', port: 'SIM:toledo' }); const r = await s.read(); await s.close(); console.log(r.status, r.kgText);`;
const SERIAL = `const s = m.ScaleLib.make({ model: 'toledo', port: '/dev/ttyUSB0' }); let out = 'leu'; try { await s.read(); } catch (e) { out = e.code; } await s.close(); console.log(out);`;
const main = (body: string) => `(async () => { ${body} })();`;

describe('Package install', () => {
  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), 'cq-scale-pack-'));
    const tgz = npm(['pack', '--silent', '--pack-destination', dir], ROOT).trim().split('\n').pop()!;
    app = join(dir, 'app');
    mkdirSync(app);
    writeFileSync(join(app, 'package.json'), '{"name":"app","private":true}');
    npm(['install', '--no-audit', '--no-fund', '--prefer-offline', join(dir, tgz)], app);
  }, 120_000);

  afterAll(() => {
    if (dir) rmSync(dir, { recursive: true, force: true });
  });

  it('ships only dist, README and package.json, without installing serialport', () => {
    expect(readdirSync(join(app, 'node_modules/cq-scale')).sort()).toEqual(['README.md', 'dist', 'package.json']);
    expect(existsSync(join(app, 'node_modules/serialport'))).toBe(false);
  });

  it('require and import of the protocol entry interpret a frame', () => {
    expect(run('p.cjs', `const m = require('cq-scale/protocol'); ${PROTOCOL}`)).toBe('1.5');
    expect(run('p.mjs', `const m = await import('cq-scale/protocol'); ${PROTOCOL}`)).toBe('1.5');
  });

  it('require and import of the main entry read the simulator', () => {
    expect(run('a.cjs', `const m = require('cq-scale'); ${main(SIMULATOR)}`)).toBe('ok 1.000');
    expect(run('a.mjs', `const m = await import('cq-scale'); ${SIMULATOR}`)).toBe('ok 1.000');
  });

  it('without serialport, make() works and the serial read fails with DEPENDENCY_MISSING', () => {
    expect(run('s.cjs', `const m = require('cq-scale'); ${main(SERIAL)}`)).toBe('DEPENDENCY_MISSING');
    expect(run('s.mjs', `const m = await import('cq-scale'); ${SERIAL}`)).toBe('DEPENDENCY_MISSING');
  });

  it('protocol entry does not import anything', () => {
    for (const file of ['protocol.js', 'protocol.cjs']) {
      expect(readFileSync(join(app, 'node_modules/cq-scale/dist', file), 'utf8')).not.toMatch(/\bimport\b|\brequire\(/);
    }
  });
});
