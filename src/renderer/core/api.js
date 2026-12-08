// System-API für die Oberfläche. Apps bekommen sie über den context in mount()
// (siehe core/app-registry.js) und benutzen NICHT window.helvetia direkt.
// Alle Funktionen geben Promises zurück. Fehler sind ApiError mit error.code und einer
// verständlichen deutschen error.message.
//
//   system.getInfo()              → SystemInfo (siehe src/main/ipc/system.js)
//
//   settings.getAll()             → { schlüssel: wert, … }
//   settings.get(key)             → wert
//   settings.set(key, value)      → speichert (Typ muss zum Standardwert passen)
//   settings.reset(key)           → zurück auf Standardwert
//   settings.onChange(fn)
//
//   settings.onChange(fn)         → fn({ key, value }) bei jeder Änderung (aus allen
//                                   Fenstern), gibt eine Funktion zum Abmelden zurück
//   Bekannte Einstellungen: src/main/services/settings-schema.js
//
//   windowState.get(appId) / windowState.set(appId, {left,top,width,height})
//   session.getOpenApps()         → string[] (zuletzt offene App-ids)
//   session.setOpenApps(ids)      → merkt die offenen Apps für den nächsten Start
//
//   files.list(dir = '')          → [{ name, path, type, size, modified, hidden }]
//                                   type: 'folder' | 'file' | 'other'
//   files.stat(path)              → { name, path, type, size, modified, hidden }
//   files.readText(path)          → string (max. 5 MB)
//   files.writeText(path, text)   → überschreibt oder legt an
//   files.createFolder(path)
//   files.rename(path, newName)   → neuer Pfad
//   files.copy(path, zielOrdner)  → kopiert, neuer Pfad
//   files.move(path, zielOrdner)  → verschiebt, neuer Pfad
//   files.search(text, dir, {limit}) → [Eintrag, …]: rekursive Namenssuche
//   files.trash(path)             → in den Papierkorb
//   Pfade sind relativ zum Home-Ordner, mit "/" getrennt ("" = Home-Ordner).
//
// Fehlercodes: UNGUELTIGER_PFAD, NICHT_GEFUNDEN, EXISTIERT_BEREITS, KEIN_ORDNER,
// KEINE_DATEI, ZU_GROSS, KEIN_ZUGRIFF, UNGUELTIGER_WERT, UNBEKANNTE_EINSTELLUNG, UNBEKANNT

export class ApiError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
  }
}

const bridge = window.helvetia;

async function unwrap(resultPromise) {
  const result = await resultPromise;
  if (result.ok) return result.value;
  throw new ApiError(result.code, result.message);
}

export const system = Object.freeze({
  getInfo: () => unwrap(bridge.system.getInfo()),
});

export const settings = Object.freeze({
  getAll: () => unwrap(bridge.settings.getAll()),
  get: (key) => unwrap(bridge.settings.get(key)),
  set: (key, value) => unwrap(bridge.settings.set(key, value)),
  reset: (key) => unwrap(bridge.settings.reset(key)),
  onChange: (callback) => bridge.settings.onChange(callback),
});

export const windowState = Object.freeze({
  get: (appId) => unwrap(bridge.windowState.get(appId)),
  set: (appId, geom) => unwrap(bridge.windowState.set(appId, geom)),
});

export const session = Object.freeze({
  getOpenApps: () => unwrap(bridge.session.getOpenApps()),
  setOpenApps: (ids) => unwrap(bridge.session.setOpenApps(ids)),
});

export const files = Object.freeze({
  list: (dir = '') => unwrap(bridge.files.list(dir)),
  stat: (p) => unwrap(bridge.files.stat(p)),
  readText: (p) => unwrap(bridge.files.readText(p)),
  writeText: (p, text) => unwrap(bridge.files.writeText(p, text)),
  createFolder: (p) => unwrap(bridge.files.createFolder(p)),
  rename: (p, newName) => unwrap(bridge.files.rename(p, newName)),
  copy: (p, targetDir) => unwrap(bridge.files.copy(p, targetDir)),
  move: (p, targetDir) => unwrap(bridge.files.move(p, targetDir)),
  search: (query, dir = '', options = {}) => unwrap(bridge.files.search(query, dir, options)),
  trash: (p) => unwrap(bridge.files.trash(p)),
});
