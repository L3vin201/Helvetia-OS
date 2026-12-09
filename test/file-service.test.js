const { test, beforeEach, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { FileService, MAX_TEXT_BYTES } = require('../src/main/services/file-service');

let base; // enthält root/ und outside/
let root;
let outside;
let trashed;
let files;

beforeEach(() => {
  base = fs.mkdtempSync(path.join(os.tmpdir(), 'helvetia-files-'));
  root = path.join(base, 'root');
  outside = path.join(base, 'outside');
  fs.mkdirSync(path.join(root, 'Dokumente'), { recursive: true });
  fs.mkdirSync(outside);
  fs.writeFileSync(path.join(root, 'Dokumente', 'brief.txt'), 'Grüezi');
  fs.writeFileSync(path.join(root, 'b.txt'), 'b');
  fs.writeFileSync(path.join(root, '.versteckt'), '');
  fs.writeFileSync(path.join(outside, 'geheim.txt'), 'geheim');
  trashed = [];
  files = new FileService(root, { trashItem: async (p) => trashed.push(p) });
});

afterEach(() => fs.rmSync(base, { recursive: true, force: true }));

const code = (expected) => (error) => {
  assert.equal(error.code, expected, error.message);
  assert.match(error.message, new RegExp(`^\\[${expected}\\] `));
  return true;
};

test('list: Ordner zuerst, dann alphabetisch, mit Details', async () => {
  const entries = await files.list('');
  assert.deepEqual(entries.map((e) => e.name), ['Dokumente', '.versteckt', 'b.txt']);
  const brief = (await files.list('Dokumente'))[0];
  assert.equal(brief.path, 'Dokumente/brief.txt');
  assert.equal(brief.type, 'file');
  assert.equal(brief.size, Buffer.byteLength('Grüezi'));
  assert.equal(entries[1].hidden, true);
  assert.ok(brief.modified > 0);
});

test('list: Fehler für Datei und fehlenden Ordner', async () => {
  await assert.rejects(files.list('b.txt'), code('KEIN_ORDNER'));
  await assert.rejects(files.list('gibtsnicht'), code('NICHT_GEFUNDEN'));
});

test('readText / writeText', async () => {
  assert.equal(await files.readText('Dokumente/brief.txt'), 'Grüezi');
  await files.writeText('Dokumente/neu.txt', 'Hallo Welt');
  assert.equal(fs.readFileSync(path.join(root, 'Dokumente', 'neu.txt'), 'utf8'), 'Hallo Welt');
  await files.writeText('Dokumente/neu.txt', 'überschrieben');
  assert.equal(await files.readText('Dokumente/neu.txt'), 'überschrieben');
  await assert.rejects(files.readText('Dokumente'), code('KEINE_DATEI'));
  await assert.rejects(files.writeText('Dokumente', 'x'), code('KEINE_DATEI'));
  await assert.rejects(files.writeText('fehlt/datei.txt', 'x'), code('NICHT_GEFUNDEN'));
  await assert.rejects(files.writeText('b.txt/datei.txt', 'x'), code('KEIN_ORDNER'));
  await assert.rejects(files.writeText('x.txt', 42), code('UNGUELTIGER_WERT'));
});

test('readText / writeText: Größenlimit', async () => {
  fs.writeFileSync(path.join(root, 'gross.txt'), Buffer.alloc(MAX_TEXT_BYTES + 1));
  await assert.rejects(files.readText('gross.txt'), code('ZU_GROSS'));
  await assert.rejects(files.writeText('x.txt', 'a'.repeat(MAX_TEXT_BYTES + 1)), code('ZU_GROSS'));
});

test('createFolder, rename, trash', async () => {
  await files.createFolder('Bilder');
  assert.ok(fs.statSync(path.join(root, 'Bilder')).isDirectory());
  await assert.rejects(files.createFolder('Bilder'), code('EXISTIERT_BEREITS'));

  assert.equal(await files.rename('Dokumente/brief.txt', 'karte.txt'), 'Dokumente/karte.txt');
  assert.ok(fs.existsSync(path.join(root, 'Dokumente', 'karte.txt')));
  await assert.rejects(files.rename('b.txt', 'Bilder'), code('EXISTIERT_BEREITS'));
  for (const bad of ['', '.', '..', 'a/b', 'a\\b']) {
    await assert.rejects(files.rename('b.txt', bad), code('UNGUELTIGER_PFAD'));
  }
  await assert.rejects(files.rename('', 'x'), code('UNGUELTIGER_PFAD'));

  await files.trash('b.txt');
  assert.deepEqual(trashed, [path.join(fs.realpathSync(root), 'b.txt')]);
  await assert.rejects(files.trash(''), code('UNGUELTIGER_PFAD'));
  await assert.rejects(files.trash('gibtsnicht'), code('NICHT_GEFUNDEN'));
});

test('copy: Datei und Ordner kopieren, Fehlerfälle', async () => {
  // Datei in einen anderen Ordner kopieren: Original bleibt.
  assert.equal(await files.copy('b.txt', 'Dokumente'), 'Dokumente/b.txt');
  assert.equal(fs.readFileSync(path.join(root, 'Dokumente', 'b.txt'), 'utf8'), 'b');
  assert.equal(fs.readFileSync(path.join(root, 'b.txt'), 'utf8'), 'b');

  // Ordner rekursiv kopieren.
  await files.createFolder('Sicherung');
  assert.equal(await files.copy('Dokumente', 'Sicherung'), 'Sicherung/Dokumente');
  assert.equal(fs.readFileSync(path.join(root, 'Sicherung', 'Dokumente', 'brief.txt'), 'utf8'), 'Grüezi');

  await assert.rejects(files.copy('b.txt', 'Dokumente'), code('EXISTIERT_BEREITS'));
  await assert.rejects(files.copy('gibtsnicht', 'Dokumente'), code('NICHT_GEFUNDEN'));
  await assert.rejects(files.copy('b.txt', 'b.txt'), code('KEIN_ORDNER'));
  await assert.rejects(files.copy('', 'Dokumente'), code('UNGUELTIGER_PFAD'));
  // Ordner nicht in sich selbst kopieren.
  await assert.rejects(files.copy('Dokumente', 'Dokumente'), code('UNGUELTIGER_PFAD'));
});

test('move: Datei und Ordner verschieben, Fehlerfälle', async () => {
  // Datei verschieben: Original verschwindet.
  assert.equal(await files.move('b.txt', 'Dokumente'), 'Dokumente/b.txt');
  assert.ok(!fs.existsSync(path.join(root, 'b.txt')));
  assert.equal(fs.readFileSync(path.join(root, 'Dokumente', 'b.txt'), 'utf8'), 'b');

  // Ordner verschieben (rekursiv).
  await files.createFolder('Archiv');
  assert.equal(await files.move('Dokumente', 'Archiv'), 'Archiv/Dokumente');
  assert.ok(!fs.existsSync(path.join(root, 'Dokumente')));
  assert.equal(fs.readFileSync(path.join(root, 'Archiv', 'Dokumente', 'brief.txt'), 'utf8'), 'Grüezi');

  await assert.rejects(files.move('gibtsnicht', 'Archiv'), code('NICHT_GEFUNDEN'));
  await assert.rejects(files.move('', 'Archiv'), code('UNGUELTIGER_PFAD'));
  // Ordner nicht in einen eigenen Unterordner verschieben.
  await assert.rejects(files.move('Archiv', 'Archiv/Dokumente'), code('UNGUELTIGER_PFAD'));
});

test('copy/move: kein Weg aus dem Wurzelordner', async () => {
  for (const op of ['copy', 'move']) {
    await assert.rejects(files[op]('b.txt', '../outside'), code('UNGUELTIGER_PFAD'));
    await assert.rejects(files[op]('../outside/geheim.txt', 'Dokumente'), code('UNGUELTIGER_PFAD'));
  }
  assert.deepEqual(fs.readdirSync(outside), ['geheim.txt']);
});

test('search: rekursive Namenssuche', async () => {
  fs.mkdirSync(path.join(root, 'Projekte', 'alpha'), { recursive: true });
  fs.writeFileSync(path.join(root, 'Projekte', 'alpha', 'plan.txt'), 'x');
  fs.writeFileSync(path.join(root, 'Projekte', 'planung.md'), 'x');
  fs.writeFileSync(path.join(root, '.geheim-plan'), 'x'); // versteckt → nicht gefunden

  const treffer = (await files.search('plan')).map((e) => e.path);
  assert.ok(treffer.includes('Projekte/alpha/plan.txt'), JSON.stringify(treffer));
  assert.ok(treffer.includes('Projekte/planung.md'), JSON.stringify(treffer));
  assert.ok(!treffer.some((p) => p.includes('geheim')), 'versteckte dürfen nicht auftauchen');

  // Groß-/Kleinschreibung egal, Suche ab Unterordner.
  assert.deepEqual((await files.search('PLAN', 'Projekte/alpha')).map((e) => e.name), ['plan.txt']);
  // Leerer Suchtext → keine Treffer, kein Fehler.
  assert.deepEqual(await files.search('   '), []);
  // limit wird beachtet.
  assert.equal((await files.search('plan', '', { limit: 1 })).length, 1);
  // Nur in Ordnern suchbar.
  await assert.rejects(files.search('x', 'b.txt'), code('KEIN_ORDNER'));
  await assert.rejects(files.search('x', 'gibtsnicht'), code('NICHT_GEFUNDEN'));
});

test('search: folgt keinen Links nach draußen', async () => {
  fs.symlinkSync(outside, path.join(root, 'link-raus'));
  fs.writeFileSync(path.join(outside, 'planXY.txt'), 'x');
  const treffer = (await files.search('plan')).map((e) => e.path);
  assert.ok(!treffer.some((p) => p.includes('planXY')), 'Suche darf Links nach draußen nicht folgen');
});

test('Sicherheit: kein Weg aus dem Wurzelordner', async () => {
  const escapes = ['..', '../outside/geheim.txt', 'Dokumente/../../outside/geheim.txt', '/etc/passwd', path.join(outside, 'geheim.txt'), 'a\0b', 'Dokumente\\..\\..\\x'];
  for (const p of escapes) {
    await assert.rejects(files.readText(p), code('UNGUELTIGER_PFAD'), p);
    await assert.rejects(files.writeText(p, 'x'), code('UNGUELTIGER_PFAD'), p);
    await assert.rejects(files.list(p), code('UNGUELTIGER_PFAD'), p);
  }
  for (const p of [null, 42, {}]) {
    await assert.rejects(files.list(p), code('UNGUELTIGER_PFAD'));
  }
  // Ohne Angabe: Wurzelordner
  assert.ok((await files.list()).length > 0);
  // ".." innerhalb des Wurzelordners ist erlaubt
  assert.equal(await files.readText('Dokumente/../b.txt'), 'b');
  assert.equal(fs.readFileSync(path.join(outside, 'geheim.txt'), 'utf8'), 'geheim');
});

test('Sicherheit: symbolische Links nach draußen', async () => {
  fs.symlinkSync(outside, path.join(root, 'link-ordner'));
  fs.symlinkSync(path.join(outside, 'geheim.txt'), path.join(root, 'link-datei'));
  fs.symlinkSync(path.join(root, 'b.txt'), path.join(root, 'link-innen'));

  await assert.rejects(files.list('link-ordner'), code('UNGUELTIGER_PFAD'));
  await assert.rejects(files.readText('link-datei'), code('UNGUELTIGER_PFAD'));
  await assert.rejects(files.readText('link-ordner/geheim.txt'), code('UNGUELTIGER_PFAD'));
  await assert.rejects(files.writeText('link-datei', 'x'), code('UNGUELTIGER_PFAD'));
  await assert.rejects(files.writeText('link-ordner/neu.txt', 'x'), code('UNGUELTIGER_PFAD'));
  await assert.rejects(files.createFolder('link-ordner/neu'), code('UNGUELTIGER_PFAD'));
  assert.deepEqual(fs.readdirSync(outside), ['geheim.txt']);
  assert.equal(fs.readFileSync(path.join(outside, 'geheim.txt'), 'utf8'), 'geheim');

  // In der Liste erscheinen Links nach draußen ohne Details über ihr Ziel.
  const entries = await files.list('');
  const linkDatei = entries.find((e) => e.name === 'link-datei');
  assert.deepEqual([linkDatei.type, linkDatei.size], ['other', 0]);
  // Links nach innen funktionieren normal.
  assert.equal(await files.readText('link-innen'), 'b');
  assert.equal(entries.find((e) => e.name === 'link-innen').type, 'file');
  // Der Link selbst darf in den Papierkorb (nicht sein Ziel).
  await files.trash('link-datei');
  assert.deepEqual(trashed, [path.join(fs.realpathSync(root), 'link-datei')]);
});
