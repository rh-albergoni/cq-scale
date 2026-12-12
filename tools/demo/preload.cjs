// Ponte entre a tela e o processo principal: só estas funções ficam visíveis.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('demo', {
  meta: () => ipcRenderer.invoke('meta'),
  ports: () => ipcRenderer.invoke('ports'),
  models: () => ipcRenderer.invoke('models'),
  run: (request) => ipcRenderer.invoke('run', request),
  onReading: (fn) => ipcRenderer.on('reading', (_event, reading) => fn(reading)),
  onBytes: (fn) => ipcRenderer.on('bytes', (_event, line) => fn(line)),
});
