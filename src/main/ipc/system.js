// IPC-Handler für Systeminformationen.
// Kanal: 'system:get-info' → liefert ein einfaches Objekt (nur Daten, keine Funktionen).
const { app, ipcMain } = require('electron');
const os = require('node:os');

function registerSystemHandlers() {
  ipcMain.handle('system:get-info', () => ({
    version: app.getVersion(),
    electron: process.versions.electron,
    node: process.versions.node,
    chrome: process.versions.chrome,
    platform: os.platform(),
    release: os.release(),
    arch: os.arch(),
    hostname: os.hostname(),
    cpus: os.cpus().length,
    totalMemoryBytes: os.totalmem(),
    freeMemoryBytes: os.freemem(),
    uptimeSeconds: Math.round(os.uptime()),
  }));
}

module.exports = { registerSystemHandlers };
