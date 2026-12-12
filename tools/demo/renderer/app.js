// Tela da demo: monta a configuração, chama o processo principal e mostra a leitura.
const $ = (id) => document.getElementById(id);
const STORAGE_KEY = 'cq-scale-demo';

const STATUS = {
  ok: { label: 'Peso ok', tone: 'ok' },
  unstable: { label: 'Instável', tone: 'warn' },
  negative: { label: 'Negativo', tone: 'err' },
  overload: { label: 'Sobrecarga', tone: 'err' },
  'not-ready': { label: 'Não pronta', tone: 'idle' },
  'no-response': { label: 'Sem resposta', tone: 'err' },
  invalid: { label: 'Inválido', tone: 'err' },
};
const DEFAULT_TIMES = { readMs: 1000, totalMs: 8000, samples: 2 };
// sem formato fixo: o peso sai da posição que o usuário informa (Libratek fica em 7/9)
const NEEDS_POSITION = ['none', 'generic', 'marte', 'libratek'];
// casa com o que o simulador manda para Genérica e Marte
const DEFAULT_POSITION = { posStart: '2', posLength: '5' };
// A Libratek manda o peso mais adiante no quadro.
const positionDefaults = (model) => (model === 'libratek' ? { posStart: '7', posLength: '9' } : DEFAULT_POSITION);
const POSITION_HINT = 'Onde o peso fica no texto que a balança manda. O primeiro caractere é o 1.';
const SERIAL_FIELDS = ['baudRate', 'dataBits', 'parity', 'stopBits', 'handshake'];
const kgFormat = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 3, maximumFractionDigits: 6 });

let models = [];
let settings;
let lastHex = '';
let watching = false;
let busy = false;
let lastWatchKey = '';
const historyRows = [];

const modelInfo = () => models.find((m) => m.model === settings.model) ?? models[0];
const isSimulator = () => settings.mode === 'simulator';
const isTcp = () => /^tcp:/i.test(settings.port.trim());
// aceita 1,250 e 1.250. Vazio ou texto vira NaN
const parseDecimal = (text) => (String(text).trim() === '' ? NaN : Number(String(text).trim().replace(',', '.')));
const formatKg = (reading) => (reading.kg == null ? '–' : `${kgFormat.format(reading.kg)} kg`);
const timeNow = () => new Date().toLocaleTimeString('pt-BR');
const isPositiveInteger = (text) => /^\d+$/.test(String(text).trim()) && Number(text) >= 1;

// vazio daria posição 0 e a balança leria sempre 0 kg, sem aviso nenhum
function positionProblem() {
  if (!NEEDS_POSITION.includes(settings.model)) return '';
  if (isPositiveInteger(settings.posStart) && isPositiveInteger(settings.posLength)) return '';
  return 'Preencha o início e o tamanho do peso com números inteiros a partir de 1.';
}

function serialDefaults(model) {
  const d = models.find((m) => m.model === model).serialDefaults;
  return { baudRate: String(d.baudRate), dataBits: String(d.dataBits), parity: d.parity, stopBits: String(d.stopBits), handshake: d.flowControl };
}

function loadSettings() {
  const fallback = {
    mode: 'device', model: 'toledo', port: '', profile: 'recommended', ...serialDefaults('toledo'), ...DEFAULT_TIMES, ...DEFAULT_POSITION,
    sim: { kg: '1,250', state: 'stable', answer: 'normal', split: false },
  };
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
    const merged = { ...fallback, ...saved, sim: { ...fallback.sim, ...saved.sim } };
    return models.some((m) => m.model === merged.model) ? merged : fallback;
  } catch {
    return fallback;
  }
}

const saveSettings = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));

// o que vai para o processo principal: o peso do simulador já em número
const payload = () => ({ ...settings, sim: { ...settings.sim, kg: parseDecimal(settings.sim.kg) } });

async function run(action, args) {
  const result = await window.demo.run({ action, settings: payload(), args });
  setConnection(result.open, result.watching);
  return result;
}

/* ---------- Topo ---------- */

function setConnection(open, isWatching = watching) {
  const pill = $('pill');
  pill.className = `pill ${isWatching ? 'watch' : open ? 'on' : 'off'}`;
  pill.textContent = isWatching ? 'Monitorando' : open ? 'Ativa' : 'Inativa';
  $('btnActivate').textContent = open ? 'Desativar' : 'Ativar';
  $('btnActivate').classList.toggle('on', open);
  if (watching !== isWatching) setWatching(isWatching);
}

function updateConnLabel() {
  const info = modelInfo();
  const where = isSimulator() ? 'simulador' : settings.port.trim() || 'sem porta';
  const parityLetter = { none: 'N', even: 'E', odd: 'O', mark: 'M', space: 'S' }[settings.parity];
  const serial = isSimulator() || isTcp() ? '' : ` · ${settings.baudRate} ${settings.dataBits}${parityLetter}${settings.stopBits}`;
  $('connLabel').textContent = `${info.label} · ${where}${serial}`;
}

/* ---------- Formulário ---------- */

function fillForm() {
  document.querySelectorAll('.seg').forEach((seg) => {
    const active = seg.dataset.mode === settings.mode;
    seg.classList.toggle('active', active);
    seg.setAttribute('aria-checked', String(active));
  });
  for (const id of ['port', 'model', ...SERIAL_FIELDS, 'readMs', 'totalMs', 'samples', 'posStart', 'posLength']) $(id).value = settings[id];
  document.querySelector(`input[name=profile][value=${settings.profile}]`).checked = true;
  $('simKg').value = settings.sim.kg;
  $('simState').value = settings.sim.state;
  $('simAnswer').value = settings.sim.answer;
  $('simSplit').checked = settings.sim.split;
  refreshView();
}

function refreshView() {
  const sim = isSimulator();
  $('deviceFields').hidden = sim;
  $('simulatorNote').hidden = !sim;
  $('simulatorGroup').hidden = !sim;
  $('serialFields').disabled = isTcp();
  $('portHint').textContent = isTcp() ? 'Balança na rede. Velocidade e paridade não valem aqui.' : $('portHint').dataset.base ?? '';
  const info = modelInfo();
  const kind = info.continuous ? 'manda o peso sozinha' : 'responde quando pede';
  $('modelInfo').textContent = `${info.compatName} · nº ${info.ordinal} · ${kind}`;
  $('positionFields').hidden = !NEEDS_POSITION.includes(settings.model);
  $('positionHint').textContent = positionProblem() || POSITION_HINT;
  $('positionHint').classList.toggle('error', Boolean(positionProblem()));
  $('simState').disabled = settings.sim.answer === 'silent' || settings.sim.answer === 'garbage';
  $('simKg').disabled = $('simState').disabled;
  updateActions();
  updateConnLabel();
}

// ações sem suporte ficam desligadas com o motivo à vista
function updateActions() {
  const { features, label } = modelInfo();
  const reasons = [];
  $('price').disabled = $('btnPrice').disabled = !features.pricePerKg;
  if (!features.pricePerKg) reasons.push('Este modelo não recebe preço.');
  for (const [id, feature] of [['btnTare', 'tare'], ['btnZero', 'zero'], ['btnDisplay', 'display']]) {
    $(id).disabled = !features[feature];
    $(id).title = features[feature] ? '' : `A ${label} não aceita este comando.`;
  }
  if (!features.tare) reasons.push('Tara, zerar e display só na Toledo e na Ramuza (Self-Checkout).');
  $('btnPrice').title = features.pricePerKg ? 'Mostra o preço no visor da balança' : 'Este modelo não recebe preço.';
  $('actionsHint').textContent = reasons.join(' ');
}

let syncTimer;
// toda mudança salva e, logo depois, refaz a sessão no processo principal
function changed({ scenario = false } = {}) {
  saveSettings();
  refreshView();
  clearTimeout(syncTimer);
  syncTimer = setTimeout(async () => {
    await run('status');
    if (scenario || isSimulator()) await refreshScenario();
  }, 250);
}

function useModel(model, { keepSerial = false } = {}) {
  settings.model = model;
  if (!keepSerial) Object.assign(settings, serialDefaults(model), positionDefaults(model));
  fillForm();
  changed({ scenario: true });
}

async function refreshScenario() {
  if (!isSimulator()) return;
  const result = await run('scenario');
  const preview = $('simPreview');
  if (!result.ok) {
    preview.textContent = result.error.message;
    preview.classList.add('error');
    return;
  }
  preview.classList.remove('error');
  preview.textContent = result.data.hex || '(nada)';
  // estado que o formato do modelo não tem fica desligado
  for (const option of $('simState').options) option.disabled = option.value !== 'stable' && !result.data.states.includes(option.value);
  if ($('simState').selectedOptions[0].disabled) {
    settings.sim.state = 'stable';
    $('simState').value = 'stable';
    saveSettings();
    await refreshScenario();
  }
}

function bindForm() {
  document.querySelectorAll('.seg').forEach((seg) =>
    seg.addEventListener('click', () => {
      settings.mode = seg.dataset.mode;
      fillForm();
      changed({ scenario: true });
    }),
  );
  $('model').addEventListener('change', () => useModel($('model').value));
  $('port').addEventListener('input', () => ((settings.port = $('port').value), changed()));
  for (const id of [...SERIAL_FIELDS, 'readMs', 'totalMs', 'samples', 'posStart', 'posLength']) $(id).addEventListener('change', () => ((settings[id] = $(id).value), changed()));
  document.querySelectorAll('input[name=profile]').forEach((radio) => radio.addEventListener('change', () => ((settings.profile = radio.value), changed())));
  $('btnDefaults').addEventListener('click', () => {
    Object.assign(settings, serialDefaults(settings.model), DEFAULT_TIMES, positionDefaults(settings.model));
    fillForm();
    changed();
    toast(NEEDS_POSITION.includes(settings.model) ? 'Serial, tempos e posição do peso voltaram ao padrão.' : 'Serial e tempos voltaram ao padrão do modelo.');
  });
  $('simKg').addEventListener('input', () => ((settings.sim.kg = $('simKg').value), changed({ scenario: true })));
  $('simState').addEventListener('change', () => ((settings.sim.state = $('simState').value), changed({ scenario: true })));
  $('simAnswer').addEventListener('change', () => ((settings.sim.answer = $('simAnswer').value), changed({ scenario: true })));
  $('simSplit').addEventListener('change', () => ((settings.sim.split = $('simSplit').checked), changed({ scenario: true })));
  $('btnRefreshPorts').addEventListener('click', loadPorts);
}

async function loadPorts() {
  const list = $('portList');
  const hint = $('portHint');
  const result = await window.demo.ports();
  list.replaceChildren();
  if (!result.ok) {
    hint.dataset.base = `${result.error.message} Use o simulador ou uma balança na rede.`;
  } else {
    for (const p of result.data) {
      const option = document.createElement('option');
      option.value = p.path;
      option.label = p.friendlyName || p.manufacturer || '';
      list.append(option);
    }
    hint.dataset.base = result.data.length
      ? `${result.data.length} porta(s) encontrada(s). Clique no campo para escolher.`
      : 'Nenhuma porta serial encontrada. Confira o cabo ou digite a porta.';
  }
  refreshView();
}

/* ---------- Leitura ---------- */

function setBusy(button, text) {
  busy = Boolean(button);
  for (const id of ['btnRead', 'btnStable']) $(id).disabled = busy || watching;
  document.querySelectorAll('.btn.busy').forEach((b) => b.classList.remove('busy'));
  if (!button) return;
  button.classList.add('busy');
  $('message').textContent = text;
  $('badge').className = 'badge idle';
  $('badgeText').textContent = 'Lendo';
}

function showStatus(tone, label, message) {
  $('badge').className = `badge ${tone}`;
  $('badgeText').textContent = label;
  $('message').textContent = message;
}

function showReading(reading, ms) {
  const status = STATUS[reading.status];
  const weight = $('weight');
  weight.textContent = formatKg(reading);
  weight.className = `weight ${status.tone}`;
  showStatus(status.tone, status.label, reading.message);
  const answer = reading.alive ? 'balança respondendo' : 'nada chegou da balança';
  $('readMeta').textContent = ms == null ? `${timeNow()} · ${answer}` : `Leitura em ${ms} ms · ${answer}`;
  showRaw(reading);
  addHistory({ tone: status.tone, label: status.label, weight: reading.kg == null ? '–' : kgFormat.format(reading.kg), hex: reading.hex });
}

// problema antes de ler: o peso antigo some para ninguém confiar nele
function showProblem(label, message, meta = '') {
  $('weight').textContent = '–';
  $('weight').className = 'weight err';
  showStatus('err', label, message);
  $('readMeta').textContent = meta;
}

function showError(error) {
  showProblem('Erro', error.message, error.code);
  addHistory({ tone: 'err', label: 'erro', weight: '–', hex: error.code });
}

function showRaw(reading) {
  lastHex = reading.hex;
  $('rawHex').textContent = reading.hex || 'Nada chegou.';
  $('rawAscii').textContent = reading.hex ? reading.ascii : '';
  $('btnProbe').disabled = $('btnCompare').disabled = !lastHex;
  $('toolResult').hidden = true;
}

// mostra na tela o que impede de ler e devolve true nesse caso
function readBlocked(verb) {
  if (!isSimulator() && !settings.port.trim()) {
    showProblem('Sem porta', `Escolha a porta da balança antes de ${verb}.`);
    $('port').focus();
    return true;
  }
  if (positionProblem()) {
    showProblem('Sem posição', positionProblem());
    $('posStart').focus();
    return true;
  }
  return false;
}

async function read(action, button, text) {
  if (busy || watching || readBlocked('ler')) return;
  setBusy(button, text);
  try {
    const result = await run(action);
    if (result.ok) showReading(result.data, result.ms);
    else showError(result.error);
  } finally {
    setBusy(null);
  }
}

function setWatching(on) {
  watching = on;
  lastWatchKey = '';
  const button = $('btnWatch');
  button.innerHTML = on ? 'Parar<kbd>Esc</kbd>' : 'Monitorar';
  button.classList.toggle('stop', on);
  setBusy(null);
}

async function toggleWatch() {
  if (watching) {
    await run('stopWatch');
    return;
  }
  if (readBlocked('monitorar')) return;
  const result = await run('watch');
  if (!result.ok) showError(result.error);
  else showStatus('idle', 'Monitorando', 'Lendo sem parar. Aperte Esc para parar.');
}

function onWatchReading(reading) {
  if (!watching) return;
  // no monitor o histórico só ganha linha quando o peso ou o estado muda
  const key = `${reading.status}|${reading.kgText}`;
  const repeated = key === lastWatchKey;
  lastWatchKey = key;
  if (repeated) {
    $('readMeta').textContent = `${timeNow()} · ${reading.alive ? 'balança respondendo' : 'nada chegou da balança'}`;
    return;
  }
  showReading(reading);
}

/* ---------- Ações da balança ---------- */

async function sendCommand(action, button, args, done) {
  button.classList.add('busy');
  try {
    const result = await run(action, args);
    toast(result.ok ? done(result.data) : result.error.message, !result.ok);
  } finally {
    button.classList.remove('busy');
  }
}

function sendPrice() {
  const price = parseDecimal($('price').value);
  if (!(price >= 0)) {
    toast('Digite o preço em reais. Ex.: 9,99', true);
    $('price').focus();
    return;
  }
  sendCommand('price', $('btnPrice'), { price }, (data) =>
    data.accepted ? 'A balança confirmou o preço.' : 'A balança não confirmou o preço. Confira o visor.',
  );
}

/* ---------- Resposta crua ---------- */

async function probe() {
  const box = $('toolResult');
  const result = await run('probe', { hex: lastHex });
  box.hidden = false;
  box.replaceChildren();
  if (!result.ok) return void (box.textContent = result.error.message);
  const title = document.createElement('p');
  title.className = 'tool-title';
  title.textContent = result.data.length
    ? `${result.data.length} modelo(s) entendem esta resposta. Os que acharam peso vêm primeiro.`
    : 'Nenhum modelo entendeu esta resposta. Confira a velocidade e a paridade.';
  box.append(title);
  const list = document.createElement('ul');
  list.className = 'probe-list';
  for (const match of result.data) {
    const item = document.createElement('li');
    const current = match.model === settings.model;
    item.innerHTML = `<span class="probe-label"></span><span class="probe-kg mono"></span>`;
    item.querySelector('.probe-label').textContent = match.label;
    item.querySelector('.probe-kg').textContent = formatKg(match);
    const use = document.createElement('button');
    use.className = 'btn small';
    use.textContent = current ? 'Em uso' : 'Usar';
    use.disabled = current;
    use.title = 'Troca o modelo e mantém a serial que leu esta resposta';
    use.addEventListener('click', () => {
      useModel(match.model, { keepSerial: true });
      toast(`Modelo trocado para ${match.label}. Leia de novo para conferir.`);
      box.hidden = true;
    });
    item.append(use);
    list.append(item);
  }
  box.append(list);
}

async function compare() {
  if (positionProblem()) return toast(positionProblem(), true);
  const box = $('toolResult');
  const result = await run('compare', { hex: lastHex });
  box.hidden = false;
  box.replaceChildren();
  if (!result.ok) return void (box.textContent = result.error.message);
  const { compat, recommended } = result.data;
  const same = compat.status === recommended.status && compat.kgText === recommended.kgText;
  const title = document.createElement('p');
  title.className = 'tool-title';
  title.textContent = same ? 'Os dois perfis leem igual.' : 'Os perfis leem diferente.';
  const grid = document.createElement('div');
  grid.className = 'compare';
  for (const [name, reading] of [['Compatível', compat], ['Recomendado', recommended]]) {
    const status = STATUS[reading.status];
    const col = document.createElement('div');
    col.className = `compare-col ${status.tone}`;
    col.innerHTML = '<h3></h3><strong class="mono"></strong><span class="compare-status"></span><small></small>';
    col.querySelector('h3').textContent = name;
    col.querySelector('strong').textContent = formatKg(reading);
    col.querySelector('.compare-status').textContent = status.label;
    col.querySelector('small').textContent = reading.message;
    grid.append(col);
  }
  box.append(title, grid);
}

/* ---------- Histórico e log ---------- */

function addHistory(row) {
  historyRows.unshift({ time: timeNow(), ...row });
  historyRows.length = Math.min(historyRows.length, 200);
  const list = $('history');
  const item = document.createElement('li');
  item.className = `history-row ${row.tone}`;
  item.innerHTML = '<time></time><span class="h-status"></span><span class="h-weight mono"></span><span class="h-hex mono"></span>';
  item.querySelector('time').textContent = historyRows[0].time;
  item.querySelector('.h-status').textContent = row.label;
  item.querySelector('.h-weight').textContent = row.weight;
  item.querySelector('.h-hex').textContent = row.hex;
  list.querySelector('.empty')?.remove();
  list.prepend(item);
  while (list.children.length > 200) list.lastElementChild.remove();
}

async function copyHistory() {
  if (historyRows.length === 0) return toast('O histórico está vazio.');
  const text = historyRows.map((r) => [r.time, r.label, r.weight, r.hex].join('\t')).join('\n');
  await navigator.clipboard.writeText(text);
  toast('Histórico copiado.');
}

let pendingBytes = [];
// simulador sem atraso manda centenas de linhas por segundo: junta e grava uma vez por quadro
function addBytes(line) {
  if (pendingBytes.push(`${timeNow()}  ${line}`) > 1) return;
  requestAnimationFrame(() => {
    const log = $('bytesLog');
    const lines = `${log.textContent}${pendingBytes.join('\n')}\n`.split('\n');
    pendingBytes = [];
    // guarda só o fim: no monitor o log cresce rápido
    log.textContent = lines.slice(-500).join('\n');
    log.scrollTop = log.scrollHeight;
  });
}

let toastTimer;
function toast(text, error = false) {
  const box = $('toast');
  box.textContent = text;
  box.classList.toggle('error', error);
  box.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (box.hidden = true), 3500);
}

/* ---------- Início ---------- */

function bindActions() {
  $('btnRead').addEventListener('click', () => read('read', $('btnRead'), 'Lendo o peso...'));
  $('btnStable').addEventListener('click', () => read('readStable', $('btnStable'), 'Esperando o peso parar...'));
  $('btnWatch').addEventListener('click', toggleWatch);
  $('btnActivate').addEventListener('click', async () => {
    const opening = $('btnActivate').textContent === 'Ativar';
    const result = await run(opening ? 'activate' : 'deactivate');
    if (!result.ok) showError(result.error);
  });
  $('btnPrice').addEventListener('click', sendPrice);
  $('btnTare').addEventListener('click', () => sendCommand('tare', $('btnTare'), {}, () => 'Tara enviada.'));
  $('btnZero').addEventListener('click', () => sendCommand('zero', $('btnZero'), {}, () => 'Pedido de zero enviado.'));
  $('btnDisplay').addEventListener('click', () => sendCommand('display', $('btnDisplay'), {}, () => 'Display enviado.'));
  $('btnProbe').addEventListener('click', probe);
  $('btnCompare').addEventListener('click', compare);
  $('btnCopy').addEventListener('click', copyHistory);
  $('btnClearLog').addEventListener('click', () => ($('bytesLog').textContent = ''));
  $('btnProbe').disabled = $('btnCompare').disabled = true;

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && watching) return void toggleWatch();
    if (event.key !== 'Enter' || event.target.tagName === 'BUTTON') return;
    event.preventDefault();
    if (event.target.id === 'price') sendPrice();
    else read('read', $('btnRead'), 'Lendo o peso...');
  });
  window.demo.onReading(onWatchReading);
  window.demo.onBytes(addBytes);
}

async function start() {
  const [meta, list] = await Promise.all([window.demo.meta(), window.demo.models()]);
  models = [...list].sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'));
  $('model').replaceChildren(...models.map((m) => new Option(m.label, m.model)));
  document.querySelector('.brand-sub').textContent = `Demo ${meta.version}`;
  settings = loadSettings();
  bindForm();
  bindActions();
  fillForm();
  changed({ scenario: true });
  await loadPorts();
  $('btnRead').focus();
}

start();
