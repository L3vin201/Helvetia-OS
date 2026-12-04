// Einstiegspunkt der Shell: verbindet Fenster-System, Apps, Startmenü und Fensterliste
// mit der Taskleiste aus index.html / theme.css. (Die Uhr steuert renderer.js.)
import { WindowManager } from '../core/window-manager.js';
import { AppRegistry } from '../core/app-registry.js';
import { setupStartMenu } from './start-menu.js';
import { setupWindowList } from './window-list.js';
import { apps } from '../apps/index.js';
import { settings } from '../core/api.js';

const windowManager = new WindowManager(document.getElementById('window-layer'));
const registry = new AppRegistry(windowManager);
apps.forEach((appDefinition) => registry.register(appDefinition));

setupStartMenu(document.getElementById('start-button'), document.getElementById('start-menu'), registry);
setupWindowList(document.querySelector('.desktop-windows'), windowManager);

// Taskleisten-Knöpfe starten ihre App.
bindLauncher('taskbar-dateien', 'dateien');
bindLauncher('taskbar-einstellungen', 'einstellungen');

function bindLauncher(buttonId, appId) {
  const button = document.getElementById(buttonId);
  if (button) button.addEventListener('click', () => registry.launch(appId));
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
