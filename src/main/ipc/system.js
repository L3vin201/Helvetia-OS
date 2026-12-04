// IPC-Handler für Systeminformationen.
// Kanal: 'system:get-info' → liefert ein einfaches Objekt (nur Daten, keine Funktionen).
const { app } = require('electron');
const os = require('node:os');
const { handle } = require('./handle');

function registerSystemHandlers() {
  handle('system:get-info', () => ({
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
