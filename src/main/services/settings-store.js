// Einstellungen: dauerhaft gespeichert als JSON-Datei.
//
// Schnittstelle:
//   const store = SettingsStore.load(filePath, defaults)
//   store.get(key)           → Wert (oder Standardwert)
//   store.getAll()           → { key: wert, … } mit allen bekannten Einstellungen
//   await store.set(key, v)  → speichert, löst 'change' aus ({ key, value })
//   await store.reset(key)   → zurück auf Standardwert
//   store.on('change', fn)
//
// Nur Schlüssel aus `defaults` sind erlaubt, und der Wert muss denselben Typ haben.
// Ist die Datei beschädigt, wird sie als *.defekt-<zeit> gesichert und mit Standardwerten
// weitergearbeitet, damit das System trotzdem startet.
const fs = require('node:fs');
const path = require('node:path');
const { EventEmitter } = require('node:events');
const { writeFileAtomic } = require('./atomic-write');
const { ServiceError } = require('./service-error');

class SettingsStore extends EventEmitter {
  #filePath;
  #defaults;
  #values;
  #writeQueue = Promise.resolve();

  constructor(filePath, defaults, values) {
    super();
    this.#filePath = filePath;
    this.#defaults = defaults;
    this.#values = values;
  }

  static load(filePath, defaults) {
    let stored = {};
    try {
      stored = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      if (typeof stored !== 'object' || stored === null || Array.isArray(stored)) {
        throw new Error('Kein JSON-Objekt');
      }
    } catch (error) {
      if (error.code !== 'ENOENT') {
        const backup = `${filePath}.defekt-${Date.now()}`;
        try {
          fs.renameSync(filePath, backup);
        } catch {
          // Sicherung ist nur ein Hilfsmittel; ohne sie geht es trotzdem weiter.
        }
        console.error(`Einstellungen beschädigt, gesichert als ${backup}:`, error.message);
      }
      stored = {};
    }

    // Nur gültige, bekannte Einträge übernehmen. Unbekannte (z.B. von älteren Versionen)
    // werden ignoriert.
    const values = {};
    for (const [key, value] of Object.entries(stored)) {
      if (Object.hasOwn(defaults, key) && sameType(value, defaults[key])) values[key] = value;
    }
    return new SettingsStore(filePath, defaults, values);
  }

  get(key) {
    this.#assertKnown(key);
    return Object.hasOwn(this.#values, key) ? this.#values[key] : this.#defaults[key];
  }

  getAll() {
    return Object.fromEntries(Object.keys(this.#defaults).map((key) => [key, this.get(key)]));
  }

  async set(key, value) {
    this.#assertKnown(key);
    if (!sameType(value, this.#defaults[key])) {
      throw new ServiceError(
        'UNGUELTIGER_WERT',
        `Einstellung „${key}“ erwartet ${typeName(this.#defaults[key])}, bekam ${typeName(value)}`,
      );
    }
    if (this.get(key) === value) return;
    this.#values[key] = value;
    await this.#save();
    this.emit('change', { key, value });
  }

  async reset(key) {
    this.#assertKnown(key);
    if (!Object.hasOwn(this.#values, key)) return;
    delete this.#values[key];
    await this.#save();
    this.emit('change', { key, value: this.#defaults[key] });
  }

  #assertKnown(key) {
    if (typeof key !== 'string' || !Object.hasOwn(this.#defaults, key)) {
      throw new ServiceError('UNBEKANNTE_EINSTELLUNG', `Unbekannte Einstellung: ${String(key)}`);
    }
  }

  // Schreibvorgänge nacheinander ausführen, damit sich zwei schnelle Änderungen
  // nicht gegenseitig überschreiben.
  #save() {
    const snapshot = JSON.stringify(this.#values, null, 2);
    this.#writeQueue = this.#writeQueue
      .catch(() => {})
      .then(async () => {
        await fs.promises.mkdir(path.dirname(this.#filePath), { recursive: true });
        await writeFileAtomic(this.#filePath, `${snapshot}\n`);
      });
    return this.#writeQueue;
  }
}

function sameType(value, reference) {
  if (typeof reference === 'number') return typeof value === 'number' && Number.isFinite(value);
  return typeof value === typeof reference && value !== null && !Array.isArray(value);
}

function typeName(value) {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'Liste';
  return { string: 'Text', number: 'Zahl', boolean: 'Ja/Nein', object: 'Objekt' }[typeof value] ?? typeof value;
}

module.exports = { SettingsStore };
