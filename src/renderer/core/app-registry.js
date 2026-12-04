// App-Verwaltung: kennt alle Apps und startet sie in einem Fenster.
//
// Eine App ist ein Objekt (siehe src/renderer/apps/README.md):
//   {
//     id: 'info',                       // eindeutig, nur a-z, 0-9, -
//     name: 'Über Helvetia-OS',         // Anzeigename
//     icon: 'apps/info/icon.svg',       // Pfad relativ zu src/renderer/
//     window: { width, height },        // optional, Startgröße
//     singleInstance: true,             // optional, Standard false
//     mount(container, context) {       // baut die Oberfläche in container
//       return () => { ... }            // optional: Aufräumen beim Schließen
//     },
//   }
//
// context: { window, system, settings, files }
//   window   → das AppWindow (setTitle, close, ...)
//   system, settings, files → System-API, beschrieben in core/api.js

import * as api from './api.js';

const ID_PATTERN = /^[a-z0-9-]+$/;

export class AppRegistry {
  #apps = new Map();
  #windowManager;
  #instances = new Map(); // app-id → Set von Fenster-ids

  constructor(windowManager) {
    this.#windowManager = windowManager;
  }

  register(appDefinition) {
    const { id, name, icon, mount } = appDefinition;
    if (typeof id !== 'string' || !ID_PATTERN.test(id)) throw new Error(`App hat ungültige id: ${id}`);
    if (this.#apps.has(id)) throw new Error(`App-id doppelt vergeben: ${id}`);
    if (typeof name !== 'string' || !name) throw new Error(`App ${id}: name fehlt`);
    if (typeof icon !== 'string' || !icon) throw new Error(`App ${id}: icon fehlt`);
    if (typeof mount !== 'function') throw new Error(`App ${id}: mount() fehlt`);
    this.#apps.set(id, appDefinition);
    this.#instances.set(id, new Set());
  }

  list() {
    return [...this.#apps.values()];
  }

  launch(id) {
    const appDefinition = this.#apps.get(id);
    if (!appDefinition) throw new Error(`Unbekannte App: ${id}`);

    const running = this.#instances.get(id);
    if (appDefinition.singleInstance && running.size > 0) {
      const [existingId] = running;
      this.#windowManager.focus(existingId);
      return;
    }

    let cleanup = null;
    const win = this.#windowManager.open({
      title: appDefinition.name,
      icon: appDefinition.icon,
      width: appDefinition.window?.width,
      height: appDefinition.window?.height,
      onClose: () => {
        running.delete(win.id);
        if (typeof cleanup === 'function') cleanup();
      },
    });
    running.add(win.id);

    try {
      cleanup = appDefinition.mount(win.contentElement, {
        window: win,
        system: api.system,
        settings: api.settings,
        files: api.files,
      });
    } catch (error) {
      console.error(`App ${id} konnte nicht gestartet werden:`, error);
      win.contentElement.replaceChildren(errorMessage(`${appDefinition.name} konnte nicht gestartet werden.`));
    }
  }
}

function errorMessage(text) {
  const p = document.createElement('p');
  p.className = 'app-error';
  p.textContent = text;
  return p;
}
