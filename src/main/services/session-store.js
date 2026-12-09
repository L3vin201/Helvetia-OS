// Merkt sich, welche Apps zuletzt offen waren, damit sie beim nächsten Start der
// Oberfläche wieder geöffnet werden können („Sitzung merken“).
//
// Format der Datei: { "openApps": ["dateien", "editor", …] }
//
// Schnittstelle:
//   const store = SessionStore.load(filePath)
//   store.getOpenApps()             → string[] (app-ids, in Reihenfolge)
//   await store.setOpenApps(ids)    → speichert (nur gültige, eindeutige ids)
//
// Eine beschädigte Datei wird verworfen (kein Absturz), es gilt dann „nichts gemerkt“.
const fs = require('node:fs');
const path = require('node:path');
const { writeFileAtomic } = require('./atomic-write');

const ID_PATTERN = /^[a-z0-9-]+$/;
const MAX_APPS = 50; // Schutz vor absurd großen Dateien.

class SessionStore {
  #filePath;
  #openApps;
  #writeQueue = Promise.resolve();

  constructor(filePath, openApps) {
    this.#filePath = filePath;
    this.#openApps = openApps;
  }

  static load(filePath) {
    let openApps = [];
    try {
      const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
        openApps = sanitize(raw.openApps);
      }
    } catch (error) {
      if (error.code !== 'ENOENT') console.error('Sitzung unlesbar, wird ignoriert:', error.message);
      openApps = [];
    }
    return new SessionStore(filePath, openApps);
  }

  getOpenApps() {
    return [...this.#openApps];
  }

  async setOpenApps(ids) {
    this.#openApps = sanitize(ids);
    await this.#save();
  }

  #save() {
    const snapshot = JSON.stringify({ openApps: this.#openApps }, null, 2);
    this.#writeQueue = this.#writeQueue
      .catch(() => {})
      .then(async () => {
        await fs.promises.mkdir(path.dirname(this.#filePath), { recursive: true });
        await writeFileAtomic(this.#filePath, `${snapshot}\n`);
      });
    return this.#writeQueue;
  }
}

// Übernimmt nur gültige app-ids, ohne Dubletten, höchstens MAX_APPS.
function sanitize(ids) {
  if (!Array.isArray(ids)) return [];
  const seen = new Set();
  const clean = [];
  for (const id of ids) {
    if (typeof id === 'string' && ID_PATTERN.test(id) && !seen.has(id)) {
      seen.add(id);
      clean.push(id);
      if (clean.length >= MAX_APPS) break;
    }
  }
  return clean;
}

module.exports = { SessionStore };
