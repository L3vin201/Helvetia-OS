// IPC-Handler für gemerkte Fenster-Positionen (siehe services/window-state-store.js).
// Kanäle: 'window-state:get', 'window-state:set'
const { handle } = require('./handle');

function registerWindowStateHandlers(store) {
  handle('window-state:get', (appId) => store.get(appId));
  handle('window-state:set', (appId, geom) => store.set(appId, geom));
}

module.exports = { registerWindowStateHandlers };
