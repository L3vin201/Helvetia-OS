// Hauptprozess: startet die App und öffnet das Hauptfenster.
const { app, BrowserWindow, shell } = require('electron');
const path = require('node:path');
const { registerSystemHandlers } = require('./ipc/system');
const { registerSettingsHandlers } = require('./ipc/settings');
const { registerFileHandlers } = require('./ipc/files');
const { SettingsStore } = require('./services/settings-store');
const { SETTINGS_DEFAULTS } = require('./services/settings-schema');
const { FileService } = require('./services/file-service');

function createMainWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    title: 'Helvetia-OS',
    backgroundColor: '#1e1e1e',
    show: false,
    webPreferences: {
      // Sicherheit: Renderer hat keinen direkten Zugriff auf Node.js.
      // Funktionen für den Renderer werden nur über preload.js freigegeben.
      preload: path.join(__dirname, '..', 'preload', 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  // Erst anzeigen, wenn der Inhalt geladen ist (verhindert weißes Aufblitzen).
  win.once('ready-to-show', () => win.show());
  win.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'));
}

function registerServices() {
  const settings = SettingsStore.load(path.join(app.getPath('userData'), 'settings.json'), SETTINGS_DEFAULTS);
  const files = new FileService(app.getPath('home'), { trashItem: (p) => shell.trashItem(p) });

  registerSystemHandlers();
  registerSettingsHandlers(settings);
  registerFileHandlers(files);
}

app.whenReady().then(() => {
  registerServices();
  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
