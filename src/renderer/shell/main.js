// Einstiegspunkt der Shell: verbindet Fenster-System, Apps, Startmenü und Fensterliste
// mit der Taskleiste aus index.html / theme.css. (Die Uhr steuert renderer.js.)
import { WindowManager } from '../core/window-manager.js';
import { AppRegistry } from '../core/app-registry.js';
import { setupStartMenu } from './start-menu.js';
import { setupWindowList } from './window-list.js';
import { apps } from '../apps/index.js';

const windowManager = new WindowManager(document.getElementById('window-layer'));
const registry = new AppRegistry(windowManager);
apps.forEach((appDefinition) => registry.register(appDefinition));

setupStartMenu(document.getElementById('start-button'), document.getElementById('start-menu'), registry);
setupWindowList(document.querySelector('.desktop-windows'), windowManager);
