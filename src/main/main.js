// Hauptprozess: startet die App, öffnet das Hauptfenster und richtet die Dienste ein.
const { app, BrowserWindow, shell } = require('electron');
const path = require('node:path');
const { registerSystemHandlers } = require('./ipc/system');
const { registerSettingsHandlers } = require('./ipc/settings');
const { registerFileHandlers } = require('./ipc/files');
const { SettingsStore } = require('./services/settings-store');
const { SETTINGS_DEFAULTS } = require('./services/settings-schema');
const { FileService } = require('./services/file-service');
const { WindowStateStore } = require('./services/window-state-store');
const { registerWindowStateHandlers } = require('./ipc/window-state');
const { SessionStore } = require('./services/session-store');
const { registerSessionHandlers } = require('./ipc/session');

const INDEX_HTML = path.join(__dirname, '..', 'renderer', 'index.html');
// Stürzt die Oberfläche wiederholt kurz hintereinander ab, wird nicht endlos neu
// gestartet (sonst Dauerschleife). Nach dem Limit bleibt das Fenster stehen.
const MAX_RELOADS = 3;
const RELOAD_RESET_MS = 10_000;

// Nur eine Instanz von Helvetia-OS gleichzeitig. Ein zweiter Start holt das
// bestehende Fenster nach vorne, statt ein weiteres zu öffnen.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    const [win] = BrowserWindow.getAllWindows();
    if (win) {
      if (win.isMinimized()) win.restore();
      win.focus();
    }
  });
  start();
}

function createMainWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 640,
    minHeight: 400,
    title: 'Helvetia-OS',
    backgroundColor: '#1b1b30',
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
  win.loadFile(INDEX_HTML);

  guardWindow(win);
  blockUnexpectedNavigation(win);
  return win;
}

// Hält das System am Leben, wenn die Oberfläche abstürzt: ein paar Neustarts, danach
// bleibt das Fenster stehen, damit sich kein endloser Absturz-Neustart-Kreis bildet.
function guardWindow(win) {
  let reloads = 0;
  let lastReset = Date.now();

  win.webContents.on('render-process-gone', (_event, details) => {
    if (win.isDestroyed() || details.reason === 'clean-exit') return;
    console.error('Oberfläche abgestürzt:', details.reason);

    if (Date.now() - lastReset > RELOAD_RESET_MS) {
      reloads = 0;
      lastReset = Date.now();
    }
    if (reloads >= MAX_RELOADS) {
      console.error('Oberfläche startet zu oft neu, bleibt stehen.');
      return;
    }
    reloads += 1;
    win.loadFile(INDEX_HTML);
  });
}

// Die Oberfläche soll ausschließlich die eigene index.html zeigen. Jeder Versuch,
// woanders hin zu navigieren oder ein neues Fenster zu öffnen, wird unterbunden und
// stattdessen im normalen Browser des Systems geöffnet (nur http/https).
function blockUnexpectedNavigation(win) {
  win.webContents.on('will-navigate', (event, url) => {
    if (url !== win.webContents.getURL()) {
      event.preventDefault();
      openExternal(url);
    }
  });
  win.webContents.setWindowOpenHandler(({ url }) => {
    openExternal(url);
    return { action: 'deny' };
  });
}

function openExternal(url) {
  if (url.startsWith('https://') || url.startsWith('http://')) shell.openExternal(url);
}

function registerServices() {
  const settings = SettingsStore.load(path.join(app.getPath('userData'), 'settings.json'), SETTINGS_DEFAULTS);
  const files = new FileService(app.getPath('home'), { trashItem: (p) => shell.trashItem(p) });
  const windowState = WindowStateStore.load(path.join(app.getPath('userData'), 'fenster.json'));
  const session = SessionStore.load(path.join(app.getPath('userData'), 'sitzung.json'));

  registerSystemHandlers();
  registerSettingsHandlers(settings);
  registerFileHandlers(files);
  registerWindowStateHandlers(windowState);
  registerSessionHandlers(session);
}

function start() {
  // Unerwartete Fehler im Hauptprozess protokollieren, statt das ganze System
  // kommentarlos zu beenden.
  process.on('uncaughtException', (error) => console.error('Unerwarteter Fehler:', error));
  process.on('unhandledRejection', (reason) => console.error('Unbehandelte Promise-Ablehnung:', reason));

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
}
