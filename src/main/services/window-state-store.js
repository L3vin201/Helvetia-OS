// Speichert Größe und Position der Fenster je App dauerhaft, damit eine App beim
// nächsten Start wieder dort und so groß erscheint wie zuletzt.
//
// Format der Datei: { "<app-id>": { left, top, width, height }, … }
//
// Schnittstelle:
//   const store = WindowStateStore.load(filePath)
//   store.get(appId)            → { left, top, width, height } oder null
//   store.getAll()              → { appId: geom, … }
//   await store.set(appId, geom)→ speichert (nur endliche Zahlen; sonst ignoriert)
//
// Eine beschädigte Datei wird verworfen (kein Absturz), es gilt dann „nichts gemerkt“.
const fs = require('node:fs');
const path = require('node:path');
const { writeFileAtomic } = require('./atomic-write');

const KEYS = ['left', 'top', 'width', 'height'];

class WindowStateStore {
  #filePath;
  #states;
  #writeQueue = Promise.resolve();

  constructor(filePath, states) {
    this.#filePath = filePath;
    this.#states = states;
  }

  static load(filePath) {
    let states = {};
    try {
      const raw = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
        for (const [id, geom] of Object.entries(raw)) {
          const clean = sanitize(geom);
          if (clean) states[id] = clean;
        }
      }
    } catch (error) {
      if (error.code !== 'ENOENT') console.error('Fensterzustände unlesbar, wird ignoriert:', error.message);
      states = {};
    }
    return new WindowStateStore(filePath, states);
  }

  get(appId) {
    return this.#states[appId] ? { ...this.#states[appId] } : null;
  }

  getAll() {
    return structuredClone(this.#states);
  }

  async set(appId, geom) {
    const clean = sanitize(geom);
    if (!appId || typeof appId !== 'string' || !clean) return;
    this.#states[appId] = clean;
    await this.#save();
  }

  #save() {
    const snapshot = JSON.stringify(this.#states, null, 2);
    this.#writeQueue = this.#writeQueue
      .catch(() => {})
      .then(async () => {
        await fs.promises.mkdir(path.dirname(this.#filePath), { recursive: true });
        await writeFileAtomic(this.#filePath, `${snapshot}\n`);
      });
    return this.#writeQueue;
  }
}

// Übernimmt nur ein Objekt mit genau vier endlichen Zahlen; alles andere → null.
function sanitize(geom) {
  if (!geom || typeof geom !== 'object') return null;
  const clean = {};
  for (const key of KEYS) {
    const value = geom[key];
    if (typeof value !== 'number' || !Number.isFinite(value)) return null;
    clean[key] = Math.round(value);
  }
  if (clean.width <= 0 || clean.height <= 0) return null;
  return clean;
}

module.exports = { WindowStateStore };
