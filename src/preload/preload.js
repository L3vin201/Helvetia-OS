// Preload: einzige Brücke zwischen Hauptprozess und Oberfläche.
// Neue Funktionen für die Oberfläche hier gezielt über contextBridge freigeben,
// niemals ganze Node-Module oder ipcRenderer selbst durchreichen.
//
// Apps benutzen window.helvetia NICHT direkt, sondern src/renderer/core/api.js.
// Grund: contextBridge gibt bei Fehlern nur die Meldung weiter (error.code geht verloren).
// Deshalb liefert jede Funktion hier ein Ergebnis-Objekt:
//   { ok: true, value }  oder  { ok: false, code, message }
// und api.js macht daraus wieder einen normalen Wert bzw. einen Fehler mit error.code.
//
// Kanäle und Bedeutung: siehe src/main/ipc/*.js, Beschreibung der API: core/api.js.
const { contextBridge, ipcRenderer } = require('electron');

// Electron verpackt Fehler aus dem Hauptprozess als
// "Error invoking remote method '…': Error: [CODE] Nachricht".
async function call(channel, ...args) {
  try {
    return { ok: true, value: await ipcRenderer.invoke(channel, ...args) };
  } catch (error) {
    const match = /\[([A-Z_]+)\] (.*)$/s.exec(error.message);
    return match
      ? { ok: false, code: match[1], message: match[2] }
      : { ok: false, code: 'UNBEKANNT', message: 'Unbekannter Fehler im System' };
  }
}

contextBridge.exposeInMainWorld('helvetia', {
  system: {
    getInfo: () => call('system:get-info'),
  },
  settings: {
    getAll: () => call('settings:get-all'),
    get: (key) => call('settings:get', key),
    set: (key, value) => call('settings:set', key, value),
    reset: (key) => call('settings:reset', key),
    onChange: (callback) => {
      const listener = (_event, change) => callback(change);
      ipcRenderer.on('settings:changed', listener);
      return () => ipcRenderer.removeListener('settings:changed', listener);
    },
  },
  windowState: {
    get: (appId) => call('window-state:get', appId),
    set: (appId, geom) => call('window-state:set', appId, geom),
  },
  session: {
    getOpenApps: () => call('session:get-open-apps'),
    setOpenApps: (ids) => call('session:set-open-apps', ids),
  },
  files: {
    list: (dir) => call('files:list', dir),
    stat: (p) => call('files:stat', p),
    readText: (p) => call('files:read-text', p),
    writeText: (p, text) => call('files:write-text', p, text),
    createFolder: (p) => call('files:create-folder', p),
    rename: (p, newName) => call('files:rename', p, newName),
    copy: (p, targetDir) => call('files:copy', p, targetDir),
    move: (p, targetDir) => call('files:move', p, targetDir),
    search: (query, dir, options) => call('files:search', query, dir, options),
    trash: (p) => call('files:trash', p),
  },
});
