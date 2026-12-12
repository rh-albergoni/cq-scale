// Processo principal da demo: guarda a sessão da balança e atende a tela pelo IPC.
const { app, BrowserWindow, ipcMain, shell } = require('electron');
const path = require('node:path');

// empacotado a lib vai junto em lib/. No desenvolvimento usa o dist/ do repositório
const lib = require(app.isPackaged ? path.join(__dirname, 'lib', 'index.cjs') : path.join(__dirname, '..', '..', 'dist', 'index.cjs'));
const { ScaleLib, ScaleModels, ScaleResponder, MemoryTransport, createProtocol, probeModels } = lib;

const optional = (name) => {
  try {
    return require(name);
  } catch {
    return undefined;
  }
};
// carregado aqui e entregue à lib: dentro do pacote o import() dela não acharia o binário
const deps = { serialport: optional('serialport') };

let win;
let session;
let sessionKey = '';
let stopWatch = null;

// leitura do monitor pode chegar depois que a janela fechou
const send = (channel, payload) => win && !win.isDestroyed() && win.webContents.send(channel, payload);
const toHex = (bytes) => Array.from(bytes, (b) => b.toString(16).toUpperCase().padStart(2, '0')).join(' ');
const fromHex = (hex) => Uint8Array.from(String(hex).match(/[0-9a-f]{2}/gi) ?? [], (h) => parseInt(h, 16));
const logBytes = (dir, bytes) => bytes.length > 0 && send('bytes', `${dir} ${toHex(bytes)}`);

// erro da lib vira objeto simples: o IPC perde os campos próprios de um Error
const errorInfo = (error) => ({ code: error?.code ?? 'ERRO', message: error?.message ?? String(error) });

// Uint8Array não passa inteiro pelo IPC: a tela recebe o hex e o texto legível
function readingResult(reading) {
  const { raw, ...rest } = reading;
  const ascii = Array.from(raw, (b) => (b >= 32 && b < 127 ? String.fromCharCode(b) : '.')).join('');
  return { ...rest, hex: toHex(raw), ascii };
}

// só estes leem o peso por posição (Lenke usa o próprio padrão). Nos outros a tela nem mostra o campo
const positionFrom = (s) => (['none', 'generic', 'marte', 'libratek'].includes(s.model) ? { start: Number(s.posStart), length: Number(s.posLength) } : undefined);

function bridgeFrom(s) {
  const simulated = s.mode === 'simulator';
  return {
    model: s.model,
    position: positionFrom(s),
    port: simulated ? `SIM:${s.model}` : String(s.port ?? '').trim(),
    profile: s.profile,
    serial: {
      baudRate: Number(s.baudRate),
      dataBits: Number(s.dataBits),
      parity: s.parity,
      stopBits: Number(s.stopBits),
      handshake: s.handshake,
    },
    timeouts: { readMs: Number(s.readMs) || 1000 },
    deps,
    logger: (_level, msg, data) => {
      if (msg === 'read.start') logBytes('→', fromHex(data.hex));
      if (msg === 'read.done' || msg === 'price.done') logBytes('←', fromHex(data.hex));
    },
  };
}

// a sessão só é refeita quando muda o que vai para a porta. Cenário do simulador não conta.
// Em fila: dois pedidos com configs diferentes ao mesmo tempo deixariam uma sessão órfã
let sessionQueue = Promise.resolve();
const sessionFor = (s) => (sessionQueue = sessionQueue.catch(() => {}).then(() => swapSession(s)));

async function swapSession(s) {
  const { mode, model, port, profile, baudRate, dataBits, parity, stopBits, handshake, readMs, posStart, posLength } = s;
  const key = JSON.stringify([mode, model, port, profile, baudRate, dataBits, parity, stopBits, handshake, readMs, posStart, posLength]);
  if (session && key === sessionKey) return session;
  await closeSession();
  session = ScaleLib.make(bridgeFrom(s));
  sessionKey = key;
  return session;
}

async function closeSession() {
  stopWatch?.();
  stopWatch = null;
  await session?.close().catch(() => {});
  session = undefined;
  sessionKey = '';
}

// cenário da tela → cenário do simulador. A tela já manda o peso em número
function scenarioFrom(sim) {
  if (sim.answer === 'silent') return { silent: true };
  if (sim.answer === 'garbage') return { garbage: true };
  const kg = Number(sim.kg);
  if (sim.answer === 'partial') return { partial: true, kg };
  return sim.state === 'stable' ? { kg } : { state: sim.state, kg };
}

function applyScenario(s) {
  const simulator = session?.simulator;
  if (!simulator) return;
  simulator.setScenario(scenarioFrom(s.sim));
  simulator.split = s.sim.split ? 3 : 1;
}

// lê a mesma resposta pelos dois perfis, numa sessão de memória para valer a mesma regra da leitura real
async function readAs(profile, s, raw) {
  const probe = ScaleLib.make({ model: s.model, position: positionFrom(s), profile, transport: new MemoryTransport([raw]), timeouts: { readMs: Number(s.readMs) || 1000 } });
  try {
    return readingResult(await probe.read());
  } finally {
    await probe.close();
  }
}

const actions = {
  status: async () => ({}),
  activate: async () => (await session.open(), {}),
  deactivate: async () => (await closeSession(), {}),
  read: async () => readingResult(await session.read()),
  readStable: async (s) => readingResult(await session.readStable({ samples: Number(s.samples) || 2, timeoutMs: Number(s.totalMs) || 8000 })),
  watch: async () => {
    stopWatch ??= session.watch((reading) => send('reading', readingResult(reading)));
    return {};
  },
  stopWatch: async () => {
    stopWatch?.();
    stopWatch = null;
    return {};
  },
  price: async (s, { price }) => {
    logBytes('→', createProtocol(s.model, { profile: s.profile }).pricePerKgRequest(price));
    return { accepted: await session.sendPricePerKg(price) };
  },
  tare: async (s) => (logBytes('→', createProtocol(s.model).tareRequest()), await session.tare(), {}),
  zero: async (s) => (logBytes('→', createProtocol(s.model).zeroRequest()), await session.zero(), {}),
  display: async (s) => (logBytes('→', createProtocol(s.model).displayRequest()), await session.display(), {}),
  // o que o simulador vai mandar, para a tela mostrar antes da leitura
  scenario: async (s) => {
    applyScenario(s);
    return { hex: toHex(ScaleResponder.for(s.model).respond(scenarioFrom(s.sim))), states: ScaleResponder.for(s.model).states };
  },
  probe: async (s, { hex }) =>
    probeModels(fromHex(hex), { profile: s.profile }).map(({ model, reading }) => ({ model, label: ScaleModels[model].label, ...readingResult(reading) })),
  compare: async (s, { hex }) => {
    const raw = fromHex(hex);
    return { compat: await readAs('compat', s, raw), recommended: await readAs('recommended', s, raw) };
  },
};

const isObject = (value) => typeof value === 'object' && value !== null;

async function run(request) {
  const started = Date.now();
  const state = () => ({ open: Boolean(session?.status().open), watching: Boolean(stopWatch) });
  try {
    // a tela é a única que chama, mas o IPC é fronteira: nada de ação ou formato inesperado
    const { action, settings, args = {} } = isObject(request) ? request : {};
    const handler = Object.hasOwn(actions, action) ? actions[action] : undefined;
    if (!handler || !isObject(settings) || !isObject(settings.sim) || !isObject(args)) throw Object.assign(new Error(`Pedido inválido da tela: ${String(action)}`), { code: 'ERRO' });
    if (action !== 'deactivate') await sessionFor(settings);
    // cenário do simulador vale para a próxima resposta, inclusive no meio do "Ler estável"
    if (action !== 'scenario' && settings.mode === 'simulator') applyScenario(settings);
    const data = await handler(settings, args);
    return { ok: true, data, ms: Date.now() - started, ...state() };
  } catch (error) {
    return { ok: false, error: errorInfo(error), ms: Date.now() - started, ...state() };
  }
}

function registerIpc() {
  ipcMain.handle('meta', () => ({ version: app.getVersion(), platform: process.platform, hasSerial: Boolean(deps.serialport) }));
  ipcMain.handle('models', () => ScaleLib.models());
  ipcMain.handle('ports', async () => {
    try {
      return { ok: true, data: await ScaleLib.listPorts({ deps }) };
    } catch (error) {
      return { ok: false, error: errorInfo(error) };
    }
  });
  ipcMain.handle('run', (_event, request) => run(request));
}

function createWindow() {
  win = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 1100,
    minHeight: 680,
    title: 'cq-scale Demo',
    backgroundColor: '#f4f5f7',
    autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  win.removeMenu();
  // link externo abre no navegador, nunca dentro da demo
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  // a janela nunca sai da tela da demo
  win.webContents.on('will-navigate', (event, url) => {
    event.preventDefault();
    if (/^https?:/.test(url)) shell.openExternal(url);
  });
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
}

app.whenReady().then(() => {
  registerIpc();
  createWindow();
});

// fecha a porta antes de sair, senão a COM fica presa até o processo morrer
app.on('window-all-closed', async () => {
  await closeSession();
  app.quit();
});
