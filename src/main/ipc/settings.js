// IPC-Handler für Einstellungen (siehe services/settings-store.js).
// Kanäle: 'settings:get-all', 'settings:get', 'settings:set', 'settings:reset'
// Ereignis an alle Fenster bei Änderung: 'settings:changed' mit { key, value }
const { BrowserWindow } = require('electron');
const { handle } = require('./handle');

function registerSettingsHandlers(store) {
  handle('settings:get-all', () => store.getAll());
  handle('settings:get', (key) => store.get(key));
  handle('settings:set', (key, value) => store.set(key, value));
  handle('settings:reset', (key) => store.reset(key));

  store.on('change', (change) => {
    for (const win of BrowserWindow.getAllWindows()) {
      win.webContents.send('settings:changed', change);
    }
  });
}

module.exports = { registerSettingsHandlers };
