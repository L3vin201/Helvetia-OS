// IPC-Handler für die gemerkte Sitzung (siehe services/session-store.js).
// Kanäle: 'session:get-open-apps', 'session:set-open-apps'
const { handle } = require('./handle');

function registerSessionHandlers(store) {
  handle('session:get-open-apps', () => store.getOpenApps());
  handle('session:set-open-apps', (ids) => store.setOpenApps(ids));
}

module.exports = { registerSessionHandlers };
