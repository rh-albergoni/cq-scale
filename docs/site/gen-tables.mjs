// Gera as tabelas da documentação (modelos, mensagens, erros e correções) direto do código.
// Lê src/ (só leitura) pelo esbuild porque `describeFixes` não sai no dist/.
// O build.py roda este arquivo antes de montar. Sozinho: node docs/site/gen-tables.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const PAGES = `${ROOT}docs/site/src/pages/`;

const entry = `
export { listModels } from './src/Protocol/ScaleModel.ts';
export { WeightStatus } from './src/Protocol/WeightStatus.ts';
export { ScaleErrorCode } from './src/Protocol/ScaleErrorCode.ts';
export { ScaleMessages } from './src/Protocol/ScaleMessages.ts';
export { describeFixes } from './src/Protocol/Fixes/ScaleFixes.ts';
`;
const bundle = await build({
  stdin: { contents: entry, resolveDir: ROOT, loader: 'ts' },
  bundle: true,
  format: 'esm',
  platform: 'neutral',
  write: false,
  logLevel: 'silent',
});
const lib = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString('base64')}`);
const { listModels, WeightStatus, ScaleErrorCode, ScaleMessages, describeFixes } = lib;

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const code = (s) => `<code>${esc(s)}</code>`;
// `invalid` no texto do código vira <code>invalid</code>
const inline = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>');

function table(head, rows) {
  return [
    '<div class="table-wrap">',
    '<table>',
    `<thead><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr></thead>`,
    '<tbody>',
    ...rows.map((cells) => `<tr>${cells.map((c) => `<td>${c}</td>`).join('')}</tr>`),
    '</tbody>',
    '</table>',
    '</div>',
  ].join('\n');
}

const PARITY = { none: 'N', even: 'E', odd: 'O' };
const FEATURES = { pricePerKg: 'preço/kg', tare: 'tara', zero: 'zero', display: 'display' };

function serial({ baudRate, dataBits, parity, stopBits, flowControl }) {
  const text = `${baudRate} ${dataBits}${PARITY[parity]}${stopBits}`;
  return flowControl === 'none' ? text : `${text} ${flowControl}`;
}

function howItReads(info) {
  const lines = /^lines:(\d+)$/.exec(info.reads)?.[1];
  const base = info.continuous ? 'contínua' : 'sob demanda';
  return lines ? `${base}, ${lines} linhas` : base;
}

function modelsTable() {
  const rows = listModels().map((info) => {
    const features = Object.keys(FEATURES).filter((key) => info.features[key]).map((key) => FEATURES[key]);
    return [esc(info.label), code(info.model), esc(serial(info.serialDefaults)), howItReads(info), features.length ? features.join(', ') : '—'];
  });
  return table(['Modelo', 'Valor de <code>model</code>', 'Serial padrão', 'Como lê', 'Recursos'], rows);
}

function messagesTable() {
  const rows = Object.values(WeightStatus).map((status) => [code(status), esc(ScaleMessages.status[status])]);
  rows.push([`${code('ok')} com 0 kg`, esc(ScaleMessages.emptyPlate)]);
  return table(['<code>status</code>', '<code>message</code>'], rows);
}

function errorsTable() {
  const rows = Object.values(ScaleErrorCode).map((id) => [code(id), esc(ScaleMessages.errors[id])]);
  return table(['<code>code</code>', 'Mensagem (<code>:nome</code> é trocado pelo valor)'], rows);
}

const DEFAULT_ON = { always: 'sempre', recommended: 'no <code>recommended</code>', off: 'só pedindo em <code>fixes</code>' };

function fixesTable() {
  const rows = describeFixes().map((fix) => [code(fix.id), DEFAULT_ON[fix.defaultOn], inline(fix.summary), esc(fix.testCase)]);
  return table(['Correção', 'Ligada', 'O que muda', 'Caso que prova'], rows);
}

function fill(file, marker, html) {
  const path = PAGES + file;
  const src = readFileSync(path, 'utf8');
  const re = new RegExp(`(<!-- gen:${marker} -->)[\\s\\S]*?(<!-- /gen:${marker} -->)`);
  if (!re.test(src)) throw new Error(`${file}: marcadores gen:${marker} não encontrados`);
  writeFileSync(path, src.replace(re, (_, open, close) => `${open}\n${html}\n${close}`));
}

fill('reference/models.html', 'models', modelsTable());
fill('reference/status-messages.html', 'messages', messagesTable());
fill('reference/errors.html', 'errors', errorsTable());
fill('configuration/fixes.html', 'fixes', fixesTable());
console.log(`ok: tabelas geradas (${listModels().length} modelos, ${describeFixes().length} correções)`);
