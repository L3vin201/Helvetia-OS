// Einstiegspunkt der Shell: verbindet Fenster-System, Apps, Startmenü und Fensterliste
// mit der Taskleiste aus index.html / theme.css. (Die Uhr steuert renderer.js.)
import { WindowManager } from '../core/window-manager.js';
import { AppRegistry } from '../core/app-registry.js';
import { setupStartMenu } from './start-menu.js';
import { setupWindowList } from './window-list.js';
import { setupDesktopClock } from './desktop-clock.js';
import { apps } from '../apps/index.js';
import { settings, session } from '../core/api.js';

const windowManager = new WindowManager(document.getElementById('window-layer'));
const registry = new AppRegistry(windowManager);
apps.forEach((appDefinition) => registry.register(appDefinition));

setupStartMenu(document.getElementById('start-button'), document.getElementById('start-menu'), registry);
setupWindowList(document.querySelector('.desktop-windows'), windowManager);
setupDesktopClock(document.getElementById('desktop'));

// Sitzung: zuletzt offene Apps merken und beim Start wiederherstellen.
setupSession();

// Taskleisten-Knöpfe starten ihre App.
bindLauncher('taskbar-dateien', 'dateien');
bindLauncher('taskbar-einstellungen', 'einstellungen');

function bindLauncher(buttonId, appId) {
  const button = document.getElementById(buttonId);
  if (button) button.addEventListener('click', () => registry.launch(appId));
}

// Sitzung merken (Einstellung sitzung.appsMerken): beim Start die zuletzt offenen
// Apps wieder öffnen, und bei jeder Änderung die Liste speichern.
async function setupSession() {
  let appsMerken = true;
  try {
    appsMerken = await settings.get('sitzung.appsMerken');
  } catch {
    // Standard: merken.
  }
  settings.onChange(({ key, value }) => {
    if (key === 'sitzung.appsMerken') appsMerken = value;
  });

  // Erst wiederherstellen, dann auf Änderungen hören.
  if (appsMerken) {
    try {
      const ids = await session.getOpenApps();
      for (const id of ids) if (registry.has(id)) registry.launch(id);
    } catch {
      // Nichts gemerkt oder nicht lesbar: leer starten.
    }
  }

  const speichern = debounce(() => {
    if (!appsMerken) return;
    session.setOpenApps(registry.openAppIds()).catch(() => {});
  }, 400);
  registry.onOpenAppsChange = speichern;
}

function debounce(fn, ms) {
  let timer = null;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}

// Fenster-Effekte je nach Einstellung ein-/ausschalten (Klasse am <body>).
applyEffects();
settings.onChange(({ key, value }) => {
  if (key === 'fenster.effekte') document.body.classList.toggle('ohne-effekte', !value);
});
async function applyEffects() {
  try {
    const an = await settings.get('fenster.effekte');
    document.body.classList.toggle('ohne-effekte', !an);
  } catch {
    // Standard: Effekte an.
  }
}

// Signal für shell/start-hinweis.js: die Oberfläche wurde vollständig geladen.
// Fehlt dieses Signal (z.B. wenn index.html direkt im Browser geöffnet wird und der
// Browser die ES-Module über file:// blockiert), zeigt der Hinweis an, wie man startet.
window.__helvetiaShellReady = true;
