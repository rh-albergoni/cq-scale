import { defineConfig, type Options } from 'tsup';

// sem splitting cada entrada leva sua cópia: o app usa uma entrada só e compara erro por `code`
const shared: Options = {
  format: ['esm', 'cjs'],
  dts: true,
  splitting: false,
  sourcemap: true,
  external: ['serialport'],
};

export default defineConfig([
  { ...shared, entry: { index: 'src/index.ts' }, target: 'node20', platform: 'node', clean: ['index.*'] },
  // neutral: a entrada pura roda fora do Node e não leva nada específico dele no bundle
  { ...shared, entry: { protocol: 'src/protocol.ts' }, target: 'es2022', platform: 'neutral', clean: ['protocol.*'] },
  // navegador (Web Serial): sessão e transporte do app, sem nada do Node
  { ...shared, entry: { web: 'src/web.ts' }, target: 'es2022', platform: 'browser', clean: ['web.*'] },
]);
