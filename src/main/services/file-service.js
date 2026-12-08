// Dateisystem-Dienst: Zugriff auf Dateien und Ordner, beschränkt auf einen Wurzelordner
// (im System: der Home-Ordner des Benutzers).
//
// Pfade sind immer RELATIV zum Wurzelordner und mit "/" getrennt, z.B. "Dokumente/brief.txt".
// "" ist der Wurzelordner selbst. Absolute Pfade, "..", die nach draußen führen, und
// symbolische Links, die nach draußen zeigen, werden abgelehnt. Die Oberfläche bekommt
// so nie einen absoluten Pfad zu sehen und kann nichts außerhalb erreichen.
//
// Schnittstelle (alle Methoden async):
//   list(dir)                  → [{ name, path, type, size, modified, hidden }]
//                                 type: 'folder' | 'file' | 'other', modified: ms seit 1970
//   stat(p)                    → { name, path, type, size, modified, hidden }
//   readText(p)                → string (UTF-8, max. MAX_TEXT_BYTES)
//   writeText(p, text)         → überschreibt oder legt an (Ordner muss existieren)
//   createFolder(p)            → legt einen Ordner an (Fehler, wenn vorhanden)
//   rename(p, newName)         → benennt im selben Ordner um, gibt neuen Pfad zurück
//   copy(p, zielOrdner)        → kopiert nach zielOrdner (rekursiv), gibt neuen Pfad zurück
//   move(p, zielOrdner)        → verschiebt nach zielOrdner, gibt neuen Pfad zurück
//   search(text, dir, {limit}) → [Eintrag, …]: rekursive Namenssuche ab dir
//   trash(p)                   → in den Papierkorb (nicht endgültig löschen)
//
// Fehler: ServiceError mit code UNGUELTIGER_PFAD, NICHT_GEFUNDEN, EXISTIERT_BEREITS,
// KEIN_ORDNER, KEINE_DATEI, ZU_GROSS, KEIN_ZUGRIFF.
const fs = require('node:fs/promises');
const fsSync = require('node:fs');
const path = require('node:path');
const { writeFileAtomic } = require('./atomic-write');
const { ServiceError } = require('./service-error');

const MAX_TEXT_BYTES = 5 * 1024 * 1024;
const INVALID_NAME = /[/\\\0]/;
const MAX_SEARCH_RESULTS = 500; // Obergrenze für Treffer der Suche.
const MAX_VISITED = 20_000; // Obergrenze für durchsuchte Einträge (Schutz vor Riesenbäumen).

class FileService {
  #root;
  #trashItem;

  /**
   * @param {string} rootDir Wurzelordner, außerhalb davon ist kein Zugriff möglich.
   * @param {{ trashItem: (absolutePath: string) => Promise<void> }} options
   *        trashItem: verschiebt in den Papierkorb (im System: electron shell.trashItem).
   */
  constructor(rootDir, { trashItem }) {
    this.#root = fsSync.realpathSync(rootDir);
    this.#trashItem = trashItem;
  }

  async list(dir = '') {
    const absolute = await this.#resolveExisting(dir);
    const info = await this.#statAbsolute(absolute, dir);
    if (info.type !== 'folder') throw new ServiceError('KEIN_ORDNER', `Kein Ordner: ${dir}`);

    const entries = await wrapFs(() => fs.readdir(absolute, { withFileTypes: true }), dir);
    const result = await Promise.all(
      entries.map(async (entry) => {
        const relative = joinRelative(dir, entry.name);
        try {
          // Links nur auflösen, wenn ihr Ziel innerhalb der Wurzel liegt.
          if (entry.isSymbolicLink()) await this.#resolveExisting(relative);
          return await this.#statAbsolute(path.join(absolute, entry.name), relative);
        } catch {
          // Z.B. kaputter Link oder keine Rechte: trotzdem anzeigen, nur ohne Details.
          return { name: entry.name, path: relative, type: 'other', size: 0, modified: 0, hidden: entry.name.startsWith('.') };
        }
      }),
    );
    const collator = new Intl.Collator('de-CH', { numeric: true, sensitivity: 'base' });
    return result.sort((a, b) =>
      a.type === b.type ? collator.compare(a.name, b.name) : a.type === 'folder' ? -1 : b.type === 'folder' ? 1 : 0,
    );
  }

  async stat(p) {
    return this.#statAbsolute(await this.#resolveExisting(p), normalizeRelative(p));
  }

  async readText(p) {
    const absolute = await this.#resolveExisting(p);
    const info = await this.#statAbsolute(absolute, p);
    if (info.type !== 'file') throw new ServiceError('KEINE_DATEI', `Keine Datei: ${p}`);
    if (info.size > MAX_TEXT_BYTES) throw new ServiceError('ZU_GROSS', `Datei zu groß (max. 5 MB): ${p}`);
    return wrapFs(() => fs.readFile(absolute, 'utf8'), p);
  }

  async writeText(p, text) {
    if (typeof text !== 'string') throw new ServiceError('UNGUELTIGER_WERT', 'Inhalt muss Text sein');
    if (Buffer.byteLength(text, 'utf8') > MAX_TEXT_BYTES) throw new ServiceError('ZU_GROSS', 'Text zu groß (max. 5 MB)');
    const absolute = await this.#resolveNew(p);
    const existing = await fs.lstat(absolute).catch(() => null);
    if (existing && !existing.isFile()) throw new ServiceError('KEINE_DATEI', `Keine Datei: ${p}`);
    await wrapFs(() => writeFileAtomic(absolute, text), p);
  }

  async createFolder(p) {
    const absolute = await this.#resolveNew(p);
    await wrapFs(() => fs.mkdir(absolute), p);
  }

  async rename(p, newName) {
    if (typeof newName !== 'string' || !newName || newName === '.' || newName === '..' || INVALID_NAME.test(newName)) {
      throw new ServiceError('UNGUELTIGER_PFAD', `Ungültiger Name: ${String(newName)}`);
    }
    const relative = normalizeRelative(p);
    if (relative === '') throw new ServiceError('UNGUELTIGER_PFAD', 'Der Wurzelordner kann nicht umbenannt werden');
    const absolute = this.#resolveLexical(relative);
    await fs.lstat(absolute).catch(() => {
      throw new ServiceError('NICHT_GEFUNDEN', `Nicht gefunden: ${relative}`);
    });
    await this.#resolveExisting(path.posix.dirname(relative) === '.' ? '' : path.posix.dirname(relative));

    const targetRelative = joinRelative(path.posix.dirname(relative) === '.' ? '' : path.posix.dirname(relative), newName);
    const target = this.#resolveLexical(targetRelative);
    if (await exists(target)) throw new ServiceError('EXISTIERT_BEREITS', `Existiert bereits: ${targetRelative}`);
    await wrapFs(() => fs.rename(absolute, target), relative);
    return targetRelative;
  }

  async trash(p) {
    const relative = normalizeRelative(p);
    if (relative === '') throw new ServiceError('UNGUELTIGER_PFAD', 'Der Wurzelordner kann nicht gelöscht werden');
    // Der Eintrag selbst darf ein Link sein (dann wandert nur der Link in den Papierkorb),
    // sein Ordner muss aber innerhalb der Wurzel liegen.
    const absolute = this.#resolveLexical(relative);
    await fs.lstat(absolute).catch(() => {
      throw new ServiceError('NICHT_GEFUNDEN', `Nicht gefunden: ${relative}`);
    });
    await this.#resolveExisting(path.posix.dirname(relative) === '.' ? '' : path.posix.dirname(relative));
    await this.#trashItem(absolute);
  }

  async copy(p, targetDir) {
    const { source, target, targetRelative } = await this.#prepareTransfer(p, targetDir);
    // errorOnExist zusätzlich zur eigenen Prüfung, falls zwischenzeitlich etwas entsteht.
    await wrapFs(() => fs.cp(source, target, { recursive: true, errorOnExist: true, force: false }), targetRelative);
    return targetRelative;
  }

  async move(p, targetDir) {
    const { source, target, targetRelative } = await this.#prepareTransfer(p, targetDir);
    try {
      await fs.rename(source, target);
    } catch (error) {
      // Über Dateisystemgrenzen hinweg geht rename nicht: dann kopieren und Quelle entfernen.
      if (error.code !== 'EXDEV') throw mapFsError(error, targetRelative);
      await wrapFs(() => fs.cp(source, target, { recursive: true, errorOnExist: true, force: false }), targetRelative);
      await wrapFs(() => fs.rm(source, { recursive: true, force: true }), p);
    }
    return targetRelative;
  }

  // Durchsucht einen Ordner (und alle Unterordner) nach Namen, die den Suchtext
  // enthalten (Groß-/Kleinschreibung egal). Versteckte Einträge und symbolische
  // Links werden übersprungen. Begrenzt auf `limit` Treffer und MAX_VISITED Einträge.
  async search(query, dir = '', options = {}) {
    const term = typeof query === 'string' ? query.trim().toLowerCase() : '';
    if (term === '') return [];
    const limit = Number.isInteger(options.limit) && options.limit > 0 ? Math.min(options.limit, MAX_SEARCH_RESULTS) : 200;

    const startAbs = await this.#resolveExisting(dir);
    const startInfo = await this.#statAbsolute(startAbs, dir);
    if (startInfo.type !== 'folder') throw new ServiceError('KEIN_ORDNER', `Kein Ordner: ${dir}`);

    const results = [];
    let visited = 0;
    const queue = [normalizeRelative(dir)];
    while (queue.length && results.length < limit && visited < MAX_VISITED) {
      const current = queue.shift();
      let entries;
      try {
        entries = await fs.readdir(this.#resolveLexical(current), { withFileTypes: true });
      } catch {
        continue; // z.B. keine Rechte: Ordner überspringen
      }
      for (const entry of entries) {
        if (results.length >= limit) break;
        visited += 1;
        if (entry.name.startsWith('.') || entry.isSymbolicLink()) continue; // versteckt / Link (Schleifen)
        const relative = joinRelative(current, entry.name);
        if (entry.name.toLowerCase().includes(term)) {
          try {
            results.push(await this.#statAbsolute(this.#resolveLexical(relative), relative));
          } catch {
            // Eintrag verschwunden o.ä.: auslassen
          }
        }
        if (entry.isDirectory()) queue.push(relative);
      }
    }

    const collator = new Intl.Collator('de-CH', { numeric: true, sensitivity: 'base' });
    return results.sort((a, b) =>
      a.type === b.type ? collator.compare(a.path, b.path) : a.type === 'folder' ? -1 : 1,
    );
  }

  // Gemeinsame Vorarbeit für copy/move: Quelle und Zielordner prüfen, Zielpfad bilden.
  async #prepareTransfer(p, targetDir) {
    const sourceRelative = normalizeRelative(p);
    if (sourceRelative === '') {
      throw new ServiceError('UNGUELTIGER_PFAD', 'Der Wurzelordner kann nicht kopiert oder verschoben werden');
    }
    const source = await this.#resolveExisting(sourceRelative);
    const name = path.posix.basename(sourceRelative);

    const targetDirAbsolute = await this.#resolveExisting(targetDir);
    const targetDirInfo = await fs.stat(targetDirAbsolute);
    if (!targetDirInfo.isDirectory()) throw new ServiceError('KEIN_ORDNER', `Kein Ordner: ${normalizeRelative(targetDir)}`);

    const target = path.join(targetDirAbsolute, name);
    const targetRelative = joinRelative(normalizeRelative(targetDir), name);
    // Nicht auf sich selbst und nicht in einen eigenen Unterordner (sonst Endlosschleife).
    if (target === source || isInside(source, target)) {
      throw new ServiceError('UNGUELTIGER_PFAD', 'Ziel liegt in der Quelle oder ist die Quelle selbst');
    }
    if (await exists(target)) throw new ServiceError('EXISTIERT_BEREITS', `Existiert bereits: ${targetRelative}`);
    return { source, target, targetRelative };
  }

  // ---------- Pfadprüfung ----------

  /** Wandelt einen relativen Pfad in einen absoluten um und prüft rein textuell. */
  #resolveLexical(p) {
    const relative = normalizeRelative(p);
    const absolute = path.resolve(this.#root, ...relative.split('/').filter(Boolean));
    if (!isInside(this.#root, absolute)) {
      throw new ServiceError('UNGUELTIGER_PFAD', `Pfad außerhalb des erlaubten Bereichs: ${p}`);
    }
    return absolute;
  }

  /** Für vorhandene Einträge: löst Links auf und prüft, dass das Ziel innen liegt. */
  async #resolveExisting(p) {
    const absolute = this.#resolveLexical(p);
    let real;
    try {
      real = await fs.realpath(absolute);
    } catch (error) {
      if (error.code === 'ENOENT') throw new ServiceError('NICHT_GEFUNDEN', `Nicht gefunden: ${p}`);
      throw mapFsError(error, p);
    }
    if (!isInside(this.#root, real)) {
      throw new ServiceError('UNGUELTIGER_PFAD', `Pfad zeigt außerhalb des erlaubten Bereichs: ${p}`);
    }
    return real;
  }

  /** Für neue Einträge: der übergeordnete Ordner muss existieren und innen liegen. */
  async #resolveNew(p) {
    const relative = normalizeRelative(p);
    if (relative === '') throw new ServiceError('UNGUELTIGER_PFAD', 'Kein Name angegeben');
    const name = path.posix.basename(relative);
    if (name === '.' || name === '..') throw new ServiceError('UNGUELTIGER_PFAD', `Ungültiger Name: ${name}`);
    const parentRelative = path.posix.dirname(relative) === '.' ? '' : path.posix.dirname(relative);
    const parent = await this.#resolveExisting(parentRelative);
    const parentInfo = await fs.stat(parent);
    if (!parentInfo.isDirectory()) throw new ServiceError('KEIN_ORDNER', `Kein Ordner: ${parentRelative}`);

    const absolute = path.join(parent, name);
    // Zeigt ein vorhandener Link nach draußen, darf nicht durch ihn hindurch geschrieben werden.
    const linkInfo = await fs.lstat(absolute).catch(() => null);
    if (linkInfo?.isSymbolicLink()) await this.#resolveExisting(relative);
    return absolute;
  }

  async #statAbsolute(absolute, relative) {
    const info = await wrapFs(() => fs.stat(absolute), relative);
    const normalized = normalizeRelative(relative);
    const name = normalized === '' ? '' : path.posix.basename(normalized);
    return {
      name,
      path: normalized,
      type: info.isDirectory() ? 'folder' : info.isFile() ? 'file' : 'other',
      size: info.isFile() ? info.size : 0,
      modified: Math.round(info.mtimeMs),
      hidden: name.startsWith('.'),
    };
  }
}

function normalizeRelative(p) {
  if (typeof p !== 'string' || p.includes('\0') || p.includes('\\')) {
    throw new ServiceError('UNGUELTIGER_PFAD', `Ungültiger Pfad: ${String(p)}`);
  }
  if (p.startsWith('/')) throw new ServiceError('UNGUELTIGER_PFAD', `Pfad muss relativ sein: ${p}`);
  const normalized = path.posix.normalize(p === '' ? '.' : p).replace(/\/+$/, '');
  if (normalized === '..' || normalized.startsWith('../')) {
    throw new ServiceError('UNGUELTIGER_PFAD', `Pfad außerhalb des erlaubten Bereichs: ${p}`);
  }
  return normalized === '.' ? '' : normalized;
}

function joinRelative(dir, name) {
  const base = normalizeRelative(dir);
  return base === '' ? name : `${base}/${name}`;
}

function isInside(root, candidate) {
  return candidate === root || candidate.startsWith(root.endsWith(path.sep) ? root : root + path.sep);
}

async function exists(absolute) {
  return fs.lstat(absolute).then(
    () => true,
    () => false,
  );
}

async function wrapFs(operation, relative) {
  try {
    return await operation();
  } catch (error) {
    throw mapFsError(error, relative);
  }
}

function mapFsError(error, relative) {
  if (error instanceof ServiceError) return error;
  switch (error.code) {
    case 'ENOENT':
      return new ServiceError('NICHT_GEFUNDEN', `Nicht gefunden: ${relative}`);
    case 'EEXIST':
      return new ServiceError('EXISTIERT_BEREITS', `Existiert bereits: ${relative}`);
    case 'ENOTDIR':
      return new ServiceError('KEIN_ORDNER', `Kein Ordner: ${relative}`);
    case 'EISDIR':
      return new ServiceError('KEINE_DATEI', `Keine Datei: ${relative}`);
    case 'EACCES':
    case 'EPERM':
      return new ServiceError('KEIN_ZUGRIFF', `Keine Berechtigung: ${relative}`);
    default:
      return error;
  }
}

module.exports = { FileService, MAX_TEXT_BYTES };
